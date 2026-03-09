import type { ADUser, WindowsEndpoint } from "../baramundi/types.js";
import { AppError } from "../errors.js";

export interface WindowsDeviceSearchDataSource {
  searchAdUsers(query: string): Promise<ADUser[]>;
  getWindowsEndpointsByAdUserId(adUserId: string): Promise<WindowsEndpoint[]>;
  getAllWindowsEndpoints(): Promise<WindowsEndpoint[]>;
}

export interface FindWindowsDevicesResult {
  query: string;
  hostnames: string[];
}

export async function findWindowsDevices(
  rawQuery: string,
  dataSource: WindowsDeviceSearchDataSource
): Promise<FindWindowsDevicesResult> {
  const query = rawQuery.trim();
  if (!query) {
    throw new AppError({
      code: "invalid_query",
      message: "Query must not be empty.",
      statusCode: 400
    });
  }

  const candidates = buildSearchCandidates(query);
  const adUserSearchGroups = buildAdUserSearchGroups(candidates);
  const [allWindowsEndpoints, adUserSearchResults] = await Promise.all([
    dataSource.getAllWindowsEndpoints(),
    Promise.all(adUserSearchGroups.map((searchGroup) => searchAdUsersByTerms(searchGroup, dataSource)))
  ]);

  const adUsers = dedupeAdUsers(adUserSearchResults.flat());
  const endpointsByUser = await Promise.all(
    adUsers.map((user) => dataSource.getWindowsEndpointsByAdUserId(user.id))
  );

  const endpoints = new Map<string, WindowsEndpoint>();

  for (const endpoint of endpointsByUser.flat()) {
    endpoints.set(endpoint.id, endpoint);
  }

  for (const endpoint of allWindowsEndpoints) {
    if (endpointMatchesCandidates(endpoint, candidates)) {
      endpoints.set(endpoint.id, endpoint);
    }
  }

  const hostnames = Array.from(
    new Set(
      Array.from(endpoints.values())
        .map((endpoint) => endpoint.hostName?.trim())
        .filter((hostName): hostName is string => Boolean(hostName))
    )
  ).sort((left, right) => left.localeCompare(right));

  return {
    query,
    hostnames
  };
}

export function buildSearchCandidates(rawQuery: string): string[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return [];
  }

  const candidates = new Set<string>([trimmed]);
  const punctuationReduced = trimmed.replace(/[?!.,:;]+/g, " ").replace(/\s+/g, " ").trim();
  if (punctuationReduced) {
    candidates.add(punctuationReduced);
  }

  return Array.from(candidates).sort((left, right) => right.length - left.length);
}

function buildAdUserSearchGroups(candidates: string[]): string[][] {
  const groups: string[][] = [];
  const seen = new Set<string>();

  for (const candidate of candidates) {
    const terms = tokenizeCandidate(candidate);
    if (terms.length === 0) {
      continue;
    }

    const key = terms.map((term) => simplifyText(term)).join("|");
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    groups.push(terms);
  }

  return groups;
}

async function searchAdUsersByTerms(
  terms: string[],
  dataSource: WindowsDeviceSearchDataSource
): Promise<ADUser[]> {
  const resultsByTerm = await Promise.all(terms.map((term) => dataSource.searchAdUsers(term)));
  const dedupedResults = resultsByTerm.map((users) => dedupeAdUsers(users));
  const intersectedUsers = intersectAdUsers(dedupedResults);

  return intersectedUsers.filter((user) => adUserMatchesAllTerms(user, terms));
}

function dedupeAdUsers(users: ADUser[]): ADUser[] {
  const map = new Map<string, ADUser>();

  for (const user of users) {
    map.set(user.id, user);
  }

  return Array.from(map.values());
}

function intersectAdUsers(userGroups: ADUser[][]): ADUser[] {
  if (userGroups.length === 0) {
    return [];
  }

  const [firstGroup, ...remainingGroups] = userGroups;
  if (remainingGroups.length === 0) {
    return firstGroup;
  }

  const matchingIds = new Set(firstGroup.map((user) => user.id));
  for (const group of remainingGroups) {
    const groupIds = new Set(group.map((user) => user.id));
    for (const id of Array.from(matchingIds)) {
      if (!groupIds.has(id)) {
        matchingIds.delete(id);
      }
    }
  }

  return firstGroup.filter((user) => matchingIds.has(user.id));
}

function adUserMatchesAllTerms(user: ADUser, terms: string[]): boolean {
  const searchableValues = [
    user.name,
    user.principalName,
    user.firstName,
    user.lastName,
    user.mail
  ]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => simplifyText(value));

  return terms.every((term) => {
    const simplifiedTerm = simplifyText(term);
    return searchableValues.some((value) => value.includes(simplifiedTerm));
  });
}

function endpointMatchesCandidates(endpoint: WindowsEndpoint, candidates: string[]): boolean {
  return candidates.some((candidate) => endpointMatchesCandidate(endpoint, candidate));
}

function endpointMatchesCandidate(endpoint: WindowsEndpoint, candidate: string): boolean {
  return [endpoint.hostName, endpoint.displayName, endpoint.registeredUser, endpoint.lastUser]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .some((value) => simplifyText(value).includes(simplifyText(candidate)));
}

function simplifyText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\u00df/g, "ss")
    .replace(/[^a-zA-Z0-9-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function tokenizeCandidate(candidate: string): string[] {
  const cleaned = candidate.replace(/[?!.,:;]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return [];
  }

  return Array.from(new Set(cleaned.split(" ").map((term) => term.trim()).filter(Boolean)));
}

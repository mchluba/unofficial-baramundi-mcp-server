import type { WindowsEndpoint } from "../baramundi/types.js";
import { AppError } from "../errors.js";

export interface WindowsEndpointLookupDataSource {
  searchWindowsEndpoints(query: string): Promise<WindowsEndpoint[]>;
}

export interface MatchedWindowsEndpointsResult {
  query: string;
  endpoints: WindowsEndpoint[];
}

export interface ExactWindowsEndpointResolutionResult {
  resolvedEndpoints: WindowsEndpoint[];
}

export async function findMatchedWindowsEndpoints(
  rawQuery: string,
  dataSource: WindowsEndpointLookupDataSource
): Promise<MatchedWindowsEndpointsResult> {
  const query = rawQuery.trim();
  if (!query) {
    throw new AppError({
      code: "invalid_query",
      message: "hostNameOrDisplayName must not be empty.",
      statusCode: 400
    });
  }

  return {
    query,
    endpoints: sortMatchedEndpoints(
      filterMatchingEndpoints(await dataSource.searchWindowsEndpoints(query), query),
      query
    )
  };
}

export async function resolveExactWindowsEndpoints(
  rawHostNames: string[],
  dataSource: WindowsEndpointLookupDataSource
): Promise<ExactWindowsEndpointResolutionResult> {
  const uniqueHostNames = Array.from(new Set(rawHostNames.map((hostName) => hostName.trim()).filter(Boolean)));
  if (uniqueHostNames.length === 0) {
    throw new AppError({
      code: "invalid_query",
      message: "hostNames must contain at least one exact host name or display name.",
      statusCode: 400
    });
  }

  const resolvedEndpoints: WindowsEndpoint[] = [];

  for (const hostName of uniqueHostNames) {
    const exactMatches = filterExactMatchingEndpoints(
      await dataSource.searchWindowsEndpoints(hostName),
      hostName
    );

    if (exactMatches.length === 0) {
      throw new AppError({
        code: "endpoint_not_found",
        message: `No exact Windows endpoint match found for "${hostName}".`,
        statusCode: 404
      });
    }

    if (exactMatches.length > 1) {
      throw new AppError({
        code: "ambiguous_endpoint_match",
        message: `More than one exact Windows endpoint match was found for "${hostName}".`,
        statusCode: 409
      });
    }

    resolvedEndpoints.push(exactMatches[0]);
  }

  return {
    resolvedEndpoints
  };
}

export function filterMatchingEndpoints(endpoints: WindowsEndpoint[], query: string): WindowsEndpoint[] {
  const simplifiedQuery = simplifyText(query);
  const matches = new Map<string, WindowsEndpoint>();

  for (const endpoint of endpoints) {
    const simplifiedHostName = simplifyText(endpoint.hostName);
    const simplifiedDisplayName = simplifyText(endpoint.displayName);

    if (
      (simplifiedHostName && simplifiedHostName.includes(simplifiedQuery)) ||
      (simplifiedDisplayName && simplifiedDisplayName.includes(simplifiedQuery))
    ) {
      matches.set(endpoint.id, endpoint);
    }
  }

  return Array.from(matches.values());
}

export function filterExactMatchingEndpoints(endpoints: WindowsEndpoint[], query: string): WindowsEndpoint[] {
  const simplifiedQuery = simplifyText(query);
  const matches = new Map<string, WindowsEndpoint>();

  for (const endpoint of endpoints) {
    const simplifiedHostName = simplifyText(endpoint.hostName);
    const simplifiedDisplayName = simplifyText(endpoint.displayName);

    if (
      (simplifiedHostName && simplifiedHostName === simplifiedQuery) ||
      (simplifiedDisplayName && simplifiedDisplayName === simplifiedQuery)
    ) {
      matches.set(endpoint.id, endpoint);
    }
  }

  return Array.from(matches.values());
}

export function sortMatchedEndpoints(endpoints: WindowsEndpoint[], query: string): WindowsEndpoint[] {
  const simplifiedQuery = simplifyText(query);

  return [...endpoints].sort((left, right) => {
    const rankComparison =
      getEndpointMatchRank(left, simplifiedQuery) - getEndpointMatchRank(right, simplifiedQuery);
    if (rankComparison !== 0) {
      return rankComparison;
    }

    return compareText(getEndpointSortLabel(left), getEndpointSortLabel(right));
  });
}

export function getEndpointSortLabel(endpoint: WindowsEndpoint): string {
  return endpoint.hostName?.trim() || endpoint.displayName?.trim() || endpoint.id;
}

export function compareText(left: string | null | undefined, right: string | null | undefined): number {
  return formatText(left).localeCompare(formatText(right));
}

export function formatText(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : "n/a";
}

function getEndpointMatchRank(endpoint: WindowsEndpoint, simplifiedQuery: string): number {
  const candidates = [endpoint.hostName, endpoint.displayName]
    .map((value) => simplifyText(value))
    .filter((value): value is string => value.length > 0);

  if (candidates.some((value) => value === simplifiedQuery)) {
    return 0;
  }

  if (candidates.some((value) => value.startsWith(simplifiedQuery))) {
    return 1;
  }

  return 2;
}

function simplifyText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\u00df/g, "ss")
    .replace(/[^a-zA-Z0-9-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

import type { WindowsEndpoint } from "../baramundi/types.js";
import { AppError } from "../errors.js";
import { formatText } from "./windowsEndpointLookup.js";

export interface ResolvedWindowsLogicalGroup {
  logicalGroupId: string;
  logicalGroup: string;
  endpointIds: string[];
}

export function findExactWindowsLogicalGroup(
  rawLogicalGroup: string,
  endpoints: WindowsEndpoint[]
): ResolvedWindowsLogicalGroup | undefined {
  const logicalGroup = rawLogicalGroup.trim();
  if (!logicalGroup) {
    throw new AppError({
      code: "invalid_query",
      message: "logicalGroup must not be empty.",
      statusCode: 400
    });
  }

  const groups = Array.from(buildLogicalGroupMap(endpoints).values());
  const normalizedLogicalGroup = normalizeText(logicalGroup);

  const idMatch = groups.find((group) => normalizeText(group.logicalGroupId) === normalizedLogicalGroup);
  if (idMatch) {
    return idMatch;
  }

  const nameMatches = groups.filter(
    (group) => normalizeText(group.logicalGroup) === normalizedLogicalGroup
  );
  if (nameMatches.length === 0) {
    return undefined;
  }

  if (nameMatches.length > 1) {
    throw new AppError({
      code: "ambiguous_logical_group_match",
      message: `More than one exact logical group match was found for "${logicalGroup}". Use the exact logical group ID instead.`,
      statusCode: 409
    });
  }

  return nameMatches[0];
}

function buildLogicalGroupMap(endpoints: WindowsEndpoint[]): Map<string, ResolvedWindowsLogicalGroup> {
  const groups = new Map<string, ResolvedWindowsLogicalGroup>();

  for (const endpoint of endpoints) {
    const logicalGroupId = endpoint.logicalGroupId?.trim();
    if (!logicalGroupId) {
      continue;
    }

    const existingGroup = groups.get(logicalGroupId);
    if (existingGroup) {
      existingGroup.endpointIds.push(endpoint.id);
      continue;
    }

    groups.set(logicalGroupId, {
      logicalGroupId,
      logicalGroup: formatText(endpoint.logicalGroup),
      endpointIds: [endpoint.id]
    });
  }

  return groups;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\u00df/g, "ss")
    .replace(/[^a-zA-Z0-9-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

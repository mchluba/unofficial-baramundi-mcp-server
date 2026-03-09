import type { InstalledWindowsSoftware } from "../baramundi/types.js";
import { AppError } from "../errors.js";
import { formatText } from "./windowsEndpointLookup.js";
import { aggregateInstalledWindowsSoftware, filterAggregatedSoftwareGroups } from "./softwareAggregation.js";

export interface FindInstalledWindowsSoftwareDataSource {
  getAllInstalledWindowsSoftware(query?: string): Promise<InstalledWindowsSoftware[]>;
}

export interface FindInstalledWindowsSoftwareResult {
  query: string;
  softwareGroups: ReturnType<typeof aggregateInstalledWindowsSoftware>;
}

export async function findInstalledWindowsSoftware(
  rawQuery: string,
  dataSource: FindInstalledWindowsSoftwareDataSource
): Promise<FindInstalledWindowsSoftwareResult> {
  const query = rawQuery.trim();
  if (!query) {
    throw new AppError({
      code: "invalid_query",
      message: "query must not be empty.",
      statusCode: 400
    });
  }

  const softwareGroups = filterAggregatedSoftwareGroups(
    aggregateInstalledWindowsSoftware(await dataSource.getAllInstalledWindowsSoftware(query)),
    query
  );

  return {
    query,
    softwareGroups
  };
}

export function renderFindInstalledWindowsSoftwareResult(
  result: FindInstalledWindowsSoftwareResult
): string {
  if (result.softwareGroups.length === 0) {
    return `No installed Windows software matched "${result.query}".`;
  }

  const lines = [`Installed Windows software matching "${result.query}":`];

  for (const software of result.softwareGroups) {
    lines.push(
      `- ${formatText(software.vendor)} | ${formatText(software.name)} | category=${formatText(software.category)} | deviceCount=${software.deviceCount} | versions=${software.versions.length > 0 ? software.versions.join(", ") : "n/a"} | hostNames=${software.hostNames.length > 0 ? software.hostNames.join(", ") : "n/a"}`
    );
  }

  return lines.join("\n");
}

import type { InstalledWindowsSoftware } from "../baramundi/types.js";
import { formatText } from "./windowsEndpointLookup.js";
import { aggregateInstalledWindowsSoftware } from "./softwareAggregation.js";

export interface InstalledWindowsSoftwareCatalogDataSource {
  getAllInstalledWindowsSoftware(query?: string): Promise<InstalledWindowsSoftware[]>;
}

export interface ListInstalledWindowsSoftwareCatalogResult {
  softwareCatalog: ReturnType<typeof aggregateInstalledWindowsSoftware>;
}

export async function listInstalledWindowsSoftwareCatalog(
  dataSource: InstalledWindowsSoftwareCatalogDataSource
): Promise<ListInstalledWindowsSoftwareCatalogResult> {
  return {
    softwareCatalog: aggregateInstalledWindowsSoftware(await dataSource.getAllInstalledWindowsSoftware())
  };
}

export function renderInstalledWindowsSoftwareCatalogResult(
  result: ListInstalledWindowsSoftwareCatalogResult
): string {
  if (result.softwareCatalog.length === 0) {
    return "No installed Windows software catalog entries were found.";
  }

  const lines = [`Installed Windows software catalog: ${result.softwareCatalog.length}`];

  for (const software of result.softwareCatalog) {
    lines.push(
      `- ${formatText(software.vendor)} | ${formatText(software.name)} | category=${formatText(software.category)} | deviceCount=${software.deviceCount}`
    );
  }

  return lines.join("\n");
}

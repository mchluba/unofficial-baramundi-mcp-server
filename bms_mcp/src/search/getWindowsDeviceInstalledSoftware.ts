import type { InstalledWindowsSoftware, WindowsEndpoint } from "../baramundi/types.js";
import { ensureError } from "../errors.js";
import type { Logger } from "../logger.js";
import {
  compareText,
  findMatchedWindowsEndpoints,
  formatText,
  getEndpointSortLabel
} from "./windowsEndpointLookup.js";

export interface WindowsDeviceInstalledSoftwareDataSource {
  searchWindowsEndpoints(query: string): Promise<WindowsEndpoint[]>;
  getInstalledWindowsSoftwareByEndpointId(endpointId: string): Promise<InstalledWindowsSoftware[]>;
}

export interface WindowsDeviceInstalledSoftwareResultItem {
  endpoint: WindowsEndpoint;
  status: "available" | "unavailable";
  software: InstalledWindowsSoftware[];
}

export interface GetWindowsDeviceInstalledSoftwareResult {
  query: string;
  devices: WindowsDeviceInstalledSoftwareResultItem[];
}

export async function getWindowsDeviceInstalledSoftware(
  rawQuery: string,
  dataSource: WindowsDeviceInstalledSoftwareDataSource,
  logger: Logger
): Promise<GetWindowsDeviceInstalledSoftwareResult> {
  const { query, endpoints } = await findMatchedWindowsEndpoints(rawQuery, dataSource);

  const devices = await Promise.all(
    endpoints.map(async (endpoint) => {
      try {
        const software = await dataSource.getInstalledWindowsSoftwareByEndpointId(endpoint.id);
        return {
          endpoint,
          status: "available" as const,
          software: sortInstalledSoftware(software)
        };
      } catch (error) {
        logger.warn("tool.get_windows_device_installed_software.section_unavailable", {
          query,
          endpointId: endpoint.id,
          endpointHostName: endpoint.hostName ?? undefined,
          error: ensureError(error)
        });

        return {
          endpoint,
          status: "unavailable" as const,
          software: []
        };
      }
    })
  );

  return {
    query,
    devices
  };
}

export function renderWindowsDeviceInstalledSoftwareResult(
  result: GetWindowsDeviceInstalledSoftwareResult
): string {
  if (result.devices.length === 0) {
    return `No installed software data found for "${result.query}".`;
  }

  const lines = [`Installed software for "${result.query}":`];

  result.devices.forEach((device, index) => {
    if (index > 0) {
      lines.push("", "--------------------------------------------------------------------------------");
    }

    lines.push(`Device ${index + 1}: ${getEndpointSortLabel(device.endpoint)}`);

    if (device.status === "unavailable") {
      lines.push("- installed software unavailable");
      return;
    }

    if (device.software.length === 0) {
      lines.push("- none");
      return;
    }

    for (const software of device.software) {
      lines.push(
        `- ${formatText(software.name)} | version=${formatText(software.version)} | vendor=${formatText(software.vendor)} | category=${formatText(software.category)} | source=${formatText(software.source)} | installed=${formatText(software.installed)} | lastFound=${formatText(software.lastFound)}`
      );
    }
  });

  return lines.join("\n");
}

function sortInstalledSoftware(software: InstalledWindowsSoftware[]): InstalledWindowsSoftware[] {
  return [...software].sort((left, right) => {
    const nameComparison = compareText(left.name, right.name);
    if (nameComparison !== 0) {
      return nameComparison;
    }

    return compareText(left.version, right.version);
  });
}

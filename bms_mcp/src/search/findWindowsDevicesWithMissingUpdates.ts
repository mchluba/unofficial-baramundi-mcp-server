import type { WindowsUpdateManagementState } from "../baramundi/types.js";
import { compareText, formatText } from "./windowsEndpointLookup.js";

export interface WindowsUpdateStatusDataSource {
  getAllWindowsUpdateManagementStates(): Promise<WindowsUpdateManagementState[]>;
}

export interface FindWindowsDevicesWithMissingUpdatesResult {
  devices: WindowsUpdateManagementState[];
}

export async function findWindowsDevicesWithMissingUpdates(
  dataSource: WindowsUpdateStatusDataSource
): Promise<FindWindowsDevicesWithMissingUpdatesResult> {
  const devices = (await dataSource.getAllWindowsUpdateManagementStates())
    .filter((device) => getMissingUpdateCount(device) > 0)
    .sort((left, right) => {
      const missingUpdateComparison = getMissingUpdateCount(right) - getMissingUpdateCount(left);
      if (missingUpdateComparison !== 0) {
        return missingUpdateComparison;
      }

      return compareText(left.endpointName, right.endpointName);
    });

  return {
    devices
  };
}

export function renderWindowsDevicesWithMissingUpdatesResult(
  result: FindWindowsDevicesWithMissingUpdatesResult
): string {
  if (result.devices.length === 0) {
    return "No Windows devices with missing updates were found.";
  }

  const lines = [`Windows devices with missing updates: ${result.devices.length}`];

  for (const device of result.devices) {
    lines.push(
      `- ${formatText(device.endpointName)} | updateProfile=${formatText(device.updateProfileName)} | updateState=${formatText(device.updateState)} | missingCritical=${formatNumber(device.missingCriticalUpdates)} | missingSecurity=${formatNumber(device.missingSecurityUpdates)} | missingOther=${formatNumber(device.missingOtherUpdates)} | lastInventory=${formatText(device.lastInventory)} | lastSuccessfulUpdate=${formatText(device.lastSuccessfulUpdate)}`
    );
  }

  return lines.join("\n");
}

function getMissingUpdateCount(device: WindowsUpdateManagementState): number {
  return (
    (device.missingCriticalUpdates ?? 0) +
    (device.missingSecurityUpdates ?? 0) +
    (device.missingOtherUpdates ?? 0)
  );
}

function formatNumber(value: number | null | undefined): string {
  return typeof value === "number" ? String(value) : "0";
}

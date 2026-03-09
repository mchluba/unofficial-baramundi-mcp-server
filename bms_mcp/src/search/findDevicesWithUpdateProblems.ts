import type { WindowsEndpoint, WindowsUpdateManagementState } from "../baramundi/types.js";
import { findExactWindowsLogicalGroup } from "./logicalGroupLookup.js";
import { compareText, formatText } from "./windowsEndpointLookup.js";

const PROBLEM_UPDATE_STATES = new Set(["Unknown", "InventoryOutdated", "NonCompliant"]);

export interface UpdateProblemsDataSource {
  getAllWindowsUpdateManagementStates(): Promise<WindowsUpdateManagementState[]>;
  getAllWindowsEndpoints(): Promise<WindowsEndpoint[]>;
}

export interface WindowsDeviceWithUpdateProblems {
  state: WindowsUpdateManagementState;
  endpoint?: WindowsEndpoint;
}

export interface FindDevicesWithUpdateProblemsResult {
  logicalGroup?: string;
  devices: WindowsDeviceWithUpdateProblems[];
}

export async function findDevicesWithUpdateProblems(
  rawLogicalGroup: string | undefined,
  dataSource: UpdateProblemsDataSource
): Promise<FindDevicesWithUpdateProblemsResult> {
  const logicalGroup = rawLogicalGroup?.trim() ? rawLogicalGroup.trim() : undefined;
  const [states, endpoints] = await Promise.all([
    dataSource.getAllWindowsUpdateManagementStates(),
    dataSource.getAllWindowsEndpoints()
  ]);

  const endpointById = new Map(endpoints.map((endpoint) => [endpoint.id, endpoint]));
  const resolvedLogicalGroup = logicalGroup
    ? findExactWindowsLogicalGroup(logicalGroup, endpoints)
    : undefined;
  const allowedEndpointIds = resolvedLogicalGroup
    ? new Set(resolvedLogicalGroup.endpointIds)
    : undefined;

  const devices = states
    .filter((state) => !allowedEndpointIds || allowedEndpointIds.has(state.endpointId ?? ""))
    .filter((state) => isProblemDevice(state))
    .map((state) => ({
      state,
      endpoint: state.endpointId ? endpointById.get(state.endpointId) : undefined
    }))
    .sort((left, right) => {
      const severityComparison =
        calculateProblemScore(right.state) - calculateProblemScore(left.state);
      if (severityComparison !== 0) {
        return severityComparison;
      }

      return compareText(getEndpointName(left), getEndpointName(right));
    });

  return {
    logicalGroup: resolvedLogicalGroup?.logicalGroup ?? logicalGroup,
    devices
  };
}

export function renderDevicesWithUpdateProblemsResult(
  result: FindDevicesWithUpdateProblemsResult
): string {
  const header = result.logicalGroup
    ? `Windows devices with update problems in logical group "${result.logicalGroup}": ${result.devices.length}`
    : `Windows devices with update problems: ${result.devices.length}`;

  if (result.devices.length === 0) {
    return result.logicalGroup
      ? `No Windows devices with update problems were found in logical group "${result.logicalGroup}".`
      : "No Windows devices with update problems were found.";
  }

  const lines = [header];

  for (const device of result.devices) {
    lines.push(
      `- ${formatText(device.state.endpointName)} | logicalGroup=${formatText(device.endpoint?.logicalGroup)} | updateProfile=${formatText(device.state.updateProfileName)} | updateState=${formatText(device.state.updateState)} | missingCritical=${formatNumber(device.state.missingCriticalUpdates)} | missingSecurity=${formatNumber(device.state.missingSecurityUpdates)} | missingOther=${formatNumber(device.state.missingOtherUpdates)} | blocked=${formatNumber(device.state.blockedUpdates)} | deferred=${formatNumber(device.state.deferredUpdates)} | lastInventory=${formatText(device.state.lastInventory)} | lastSuccessfulUpdate=${formatText(device.state.lastSuccessfulUpdate)}`
    );
  }

  return lines.join("\n");
}

function isProblemDevice(device: WindowsUpdateManagementState): boolean {
  return (
    (device.missingCriticalUpdates ?? 0) > 0 ||
    (device.missingSecurityUpdates ?? 0) > 0 ||
    (device.missingOtherUpdates ?? 0) > 0 ||
    (device.blockedUpdates ?? 0) > 0 ||
    (device.deferredUpdates ?? 0) > 0 ||
    PROBLEM_UPDATE_STATES.has(device.updateState ?? "")
  );
}

function calculateProblemScore(device: WindowsUpdateManagementState): number {
  return (
    (device.missingCriticalUpdates ?? 0) * 1000 +
    (device.missingSecurityUpdates ?? 0) * 100 +
    (device.missingOtherUpdates ?? 0) * 10 +
    (device.blockedUpdates ?? 0) * 10 +
    (device.deferredUpdates ?? 0) * 5 +
    getProblemStateWeight(device.updateState)
  );
}

function getProblemStateWeight(updateState: string | null | undefined): number {
  switch (updateState) {
    case "NonCompliant":
      return 3;
    case "InventoryOutdated":
      return 2;
    case "Unknown":
      return 1;
    default:
      return 0;
  }
}

function getEndpointName(device: WindowsDeviceWithUpdateProblems): string {
  return device.state.endpointName?.trim() || device.endpoint?.hostName?.trim() || "";
}

function formatNumber(value: number | null | undefined): string {
  return typeof value === "number" ? String(value) : "0";
}

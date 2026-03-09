import type {
  VariableInstance,
  WindowsEndpoint,
  WindowsUpdateManagementState
} from "../baramundi/types.js";
import { AppError, ensureError } from "../errors.js";
import type { Logger } from "../logger.js";
import {
  compareText,
  findMatchedWindowsEndpoints,
  formatText,
  getEndpointSortLabel
} from "./windowsEndpointLookup.js";

export interface WindowsDeviceDetailsDataSource {
  searchWindowsEndpoints(query: string): Promise<WindowsEndpoint[]>;
  getWindowsEndpointById(endpointId: string): Promise<WindowsEndpoint>;
  getVariableInstancesByEndpointId(endpointId: string): Promise<VariableInstance[]>;
  getWindowsUpdateManagementByEndpointId(endpointId: string): Promise<WindowsUpdateManagementState>;
}

export interface WindowsDeviceDetailsSection<T> {
  status: "available" | "unavailable";
  data: T;
}

export interface WindowsDeviceDossier {
  matchedEndpoint: WindowsEndpoint;
  endpointDetails: WindowsDeviceDetailsSection<WindowsEndpoint | undefined>;
  variables: WindowsDeviceDetailsSection<VariableInstance[]>;
  windowsUpdate: WindowsDeviceDetailsSection<WindowsUpdateManagementState | undefined>;
}

export interface GetWindowsDeviceDetailsResult {
  query: string;
  devices: WindowsDeviceDossier[];
}

export async function getWindowsDeviceDetails(
  rawQuery: string,
  dataSource: WindowsDeviceDetailsDataSource,
  logger: Logger
): Promise<GetWindowsDeviceDetailsResult> {
  const { query, endpoints: matchedEndpoints } = await findMatchedWindowsEndpoints(rawQuery, dataSource);

  const devices = await Promise.all(
    matchedEndpoints.map((endpoint) => buildWindowsDeviceDossier(query, endpoint, dataSource, logger))
  );

  return {
    query,
    devices
  };
}

export function renderWindowsDeviceDetailsResult(result: GetWindowsDeviceDetailsResult): string {
  if (result.devices.length === 0) {
    return `No Windows device details found for "${result.query}".`;
  }

  const lines = [`Windows device details for "${result.query}":`];

  result.devices.forEach((device, index) => {
    if (index > 0) {
      lines.push("", "--------------------------------------------------------------------------------");
    }

    lines.push(...renderWindowsDeviceDossier(device, index + 1));
  });

  return lines.join("\n");
}

async function buildWindowsDeviceDossier(
  query: string,
  matchedEndpoint: WindowsEndpoint,
  dataSource: WindowsDeviceDetailsDataSource,
  logger: Logger
): Promise<WindowsDeviceDossier> {
  const [endpointDetails, variables, windowsUpdate] = await Promise.allSettled([
    dataSource.getWindowsEndpointById(matchedEndpoint.id),
    dataSource.getVariableInstancesByEndpointId(matchedEndpoint.id),
    dataSource.getWindowsUpdateManagementByEndpointId(matchedEndpoint.id)
  ]);

  return {
    matchedEndpoint,
    endpointDetails: toSectionResult(endpointDetails, undefined, logger, {
      query,
      endpointId: matchedEndpoint.id,
      endpointHostName: matchedEndpoint.hostName ?? undefined,
      section: "endpoint_details"
    }),
    variables: toSectionResult(variables, [], logger, {
      query,
      endpointId: matchedEndpoint.id,
      endpointHostName: matchedEndpoint.hostName ?? undefined,
      section: "variables"
    }),
    windowsUpdate: toSectionResult(windowsUpdate, undefined, logger, {
      query,
      endpointId: matchedEndpoint.id,
      endpointHostName: matchedEndpoint.hostName ?? undefined,
      section: "windows_update"
    })
  };
}

function toSectionResult<T>(
  settledResult: PromiseSettledResult<T>,
  fallbackData: T,
  logger: Logger,
  metadata: Record<string, unknown>
): WindowsDeviceDetailsSection<T> {
  if (settledResult.status === "fulfilled") {
    return {
      status: "available",
      data: settledResult.value
    };
  }

  logger.warn("tool.get_windows_device_details.section_unavailable", {
    ...metadata,
    error: ensureError(settledResult.reason)
  });

  return {
    status: "unavailable",
    data: fallbackData
  };
}

function renderWindowsDeviceDossier(device: WindowsDeviceDossier, index: number): string[] {
  const endpoint = device.endpointDetails.data ?? device.matchedEndpoint;
  const lines = [`Device ${index}: ${getEndpointSortLabel(endpoint)}`];

  renderOverviewSection(lines, endpoint, device.endpointDetails.status);
  renderHardwareSection(lines, endpoint, device.endpointDetails.status);
  renderNetworkSection(lines, endpoint, device.endpointDetails.status);
  renderVariablesSection(lines, device.variables);
  renderWindowsUpdateSection(lines, device.windowsUpdate);

  return lines;
}

function renderOverviewSection(
  lines: string[],
  endpoint: WindowsEndpoint,
  endpointDetailsStatus: WindowsDeviceDetailsSection<WindowsEndpoint | undefined>["status"]
): void {
  lines.push("", "Overview");
  if (endpointDetailsStatus === "unavailable") {
    lines.push("- endpoint detail unavailable; showing search result fields where possible");
  }

  appendKeyValue(lines, "hostName", endpoint.hostName);
  appendKeyValue(lines, "displayName", endpoint.displayName);
  appendKeyValue(lines, "registeredUser", endpoint.registeredUser);
  appendKeyValue(lines, "lastUser", endpoint.lastUser);
  appendKeyValue(lines, "logicalGroup", endpoint.logicalGroup);
  appendKeyValue(lines, "operatingSystem", endpoint.operatingSystem);
  appendKeyValue(lines, "osVersion", endpoint.osVersionString);
  appendKeyValue(lines, "osVersionText", endpoint.osVersionText);
  appendKeyValue(lines, "domain", endpoint.domain);
  appendKeyValue(lines, "clientAgentVersion", endpoint.clientAgentVersion);
  appendKeyValue(lines, "clientAgentState", endpoint.clientAgentState);
  appendKeyValue(lines, "activity", endpoint.activity);
  appendKeyValue(lines, "lastSeen", endpoint.lastSeen);
  appendKeyValue(lines, "lastBoot", endpoint.lastBoot);
  appendKeyValue(lines, "bootMode", endpoint.bootMode);
  appendKeyValue(lines, "timeZone", endpoint.timeZone);
  appendKeyValue(lines, "assignedScanner", endpoint.assignedScannerName);
  appendKeyValue(lines, "comment", endpoint.comment);
}

function renderHardwareSection(
  lines: string[],
  endpoint: WindowsEndpoint,
  endpointDetailsStatus: WindowsDeviceDetailsSection<WindowsEndpoint | undefined>["status"]
): void {
  lines.push("", "Hardware");
  if (endpointDetailsStatus === "unavailable") {
    lines.push("- unavailable");
    return;
  }

  appendKeyValue(lines, "manufacturer", endpoint.manufacturer);
  appendKeyValue(lines, "modelName", endpoint.modelName);
  appendKeyValue(lines, "serialNumber", endpoint.serialNumber);
  appendKeyValue(lines, "totalRAM", formatBytes(endpoint.totalRAM));
  appendKeyValue(lines, "cpuName", endpoint.cpu?.name);
  appendKeyValue(lines, "cpuType", endpoint.cpu?.type);
  appendKeyValue(lines, "cpuArchitecture", endpoint.cpu?.architecture);
  appendKeyValue(lines, "cpuFrequencyHz", formatNumber(endpoint.cpu?.frequency));
  appendKeyValue(lines, "physicalCPUs", formatNumber(endpoint.cpu?.physicalCPUs));
  appendKeyValue(lines, "physicalCores", formatNumber(endpoint.cpu?.totalCores));
  appendKeyValue(lines, "logicalCores", formatNumber(endpoint.cpu?.logicalCores));
}

function renderNetworkSection(
  lines: string[],
  endpoint: WindowsEndpoint,
  endpointDetailsStatus: WindowsDeviceDetailsSection<WindowsEndpoint | undefined>["status"]
): void {
  lines.push("", "Network");
  if (endpointDetailsStatus === "unavailable") {
    lines.push("- unavailable");
    return;
  }

  appendKeyValue(lines, "primaryIP", endpoint.primaryIP);
  appendKeyValue(lines, "ipList", endpoint.ipList);
  appendKeyValue(lines, "primarySubnetMask", endpoint.primarySubnetMask);
  appendKeyValue(lines, "primaryMAC", endpoint.primaryMAC);
  appendKeyValue(lines, "logicalMAC", endpoint.logicalMAC);
  appendKeyValue(lines, "macList", endpoint.macList);
  appendKeyValue(lines, "ipNetwork", endpoint.ipNetworkName);
  appendKeyValue(lines, "clientAgentNetworkMode", endpoint.clientAgentLink?.networkMode);
  appendKeyValue(lines, "clientAgentLastNetworkMode", endpoint.clientAgentLink?.lastNetworkMode);
  appendKeyValue(
    lines,
    "extendedInternetMode",
    formatBoolean(endpoint.clientAgentLink?.extendedInternetMode)
  );
}

function renderVariablesSection(
  lines: string[],
  section: WindowsDeviceDetailsSection<VariableInstance[]>
): void {
  lines.push("", "Variables");
  if (section.status === "unavailable") {
    lines.push("- unavailable");
    return;
  }

  const variables = [...section.data].sort((left, right) => {
    const nameComparison = compareText(left.name, right.name);
    if (nameComparison !== 0) {
      return nameComparison;
    }

    return compareText(left.ownerName, right.ownerName);
  });

  if (variables.length === 0) {
    lines.push("- none");
    return;
  }

  for (const variable of variables) {
    lines.push(
      `- ${formatText(variable.name)} = ${formatText(variable.value)} | scope=${formatText(variable.scope)} | category=${formatText(variable.category)} | type=${formatText(variable.type)} | default=${formatBoolean(variable.isDefault)} | owner=${formatText(variable.ownerName)}`
    );
  }
}

function renderWindowsUpdateSection(
  lines: string[],
  section: WindowsDeviceDetailsSection<WindowsUpdateManagementState | undefined>
): void {
  lines.push("", "Windows Update");
  if (section.status === "unavailable" || !section.data) {
    lines.push("- unavailable");
    return;
  }

  appendKeyValue(lines, "updateProfile", section.data.updateProfileName);
  appendKeyValue(lines, "updateState", section.data.updateState);
  appendKeyValue(lines, "missingCriticalUpdates", formatNumber(section.data.missingCriticalUpdates));
  appendKeyValue(lines, "missingSecurityUpdates", formatNumber(section.data.missingSecurityUpdates));
  appendKeyValue(lines, "missingOtherUpdates", formatNumber(section.data.missingOtherUpdates));
  appendKeyValue(lines, "deferredUpdates", formatNumber(section.data.deferredUpdates));
  appendKeyValue(lines, "blockedUpdates", formatNumber(section.data.blockedUpdates));
  appendKeyValue(
    lines,
    "featureUpdatesAvailable",
    formatBoolean(section.data.featureUpdatesAvailable)
  );
  appendKeyValue(lines, "lastInventory", section.data.lastInventory);
  appendKeyValue(lines, "lastSuccessfulUpdate", section.data.lastSuccessfulUpdate);
  appendKeyValue(lines, "targetReleaseVersion", section.data.targetReleaseVersion);
}

function appendKeyValue(lines: string[], key: string, value: string | number | boolean | null | undefined): void {
  lines.push(`- ${key}: ${formatScalar(value)}`);
}

function formatScalar(value: string | number | boolean | null | undefined): string {
  if (typeof value === "boolean") {
    return formatBoolean(value);
  }

  if (typeof value === "number") {
    return formatNumber(value);
  }

  return formatText(value);
}

function formatNumber(value: number | null | undefined): string {
  return typeof value === "number" ? String(value) : "n/a";
}

function formatBoolean(value: boolean | null | undefined): string {
  if (value === true) {
    return "true";
  }

  if (value === false) {
    return "false";
  }

  return "n/a";
}

function formatBytes(value: number | null | undefined): string {
  if (typeof value !== "number" || value <= 0) {
    return "n/a";
  }

  const gib = value / (1024 ** 3);
  return `${gib.toFixed(2)} GiB (${value} bytes)`;
}

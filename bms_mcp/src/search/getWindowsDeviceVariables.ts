import type { VariableInstance, WindowsEndpoint } from "../baramundi/types.js";
import { ensureError } from "../errors.js";
import type { Logger } from "../logger.js";
import {
  compareText,
  findMatchedWindowsEndpoints,
  formatText,
  getEndpointSortLabel
} from "./windowsEndpointLookup.js";

export interface WindowsDeviceVariablesDataSource {
  searchWindowsEndpoints(query: string): Promise<WindowsEndpoint[]>;
  getVariableInstancesByEndpointId(endpointId: string): Promise<VariableInstance[]>;
}

export interface WindowsDeviceVariablesResultItem {
  endpoint: WindowsEndpoint;
  status: "available" | "unavailable";
  variables: VariableInstance[];
}

export interface GetWindowsDeviceVariablesResult {
  query: string;
  devices: WindowsDeviceVariablesResultItem[];
}

export async function getWindowsDeviceVariables(
  rawQuery: string,
  dataSource: WindowsDeviceVariablesDataSource,
  logger: Logger
): Promise<GetWindowsDeviceVariablesResult> {
  const { query, endpoints } = await findMatchedWindowsEndpoints(rawQuery, dataSource);

  const devices = await Promise.all(
    endpoints.map(async (endpoint) => {
      try {
        const variables = await dataSource.getVariableInstancesByEndpointId(endpoint.id);
        return {
          endpoint,
          status: "available" as const,
          variables: sortVariables(variables)
        };
      } catch (error) {
        logger.warn("tool.get_windows_device_variables.section_unavailable", {
          query,
          endpointId: endpoint.id,
          endpointHostName: endpoint.hostName ?? undefined,
          error: ensureError(error)
        });

        return {
          endpoint,
          status: "unavailable" as const,
          variables: []
        };
      }
    })
  );

  return {
    query,
    devices
  };
}

export function renderWindowsDeviceVariablesResult(result: GetWindowsDeviceVariablesResult): string {
  if (result.devices.length === 0) {
    return `No variable data found for "${result.query}".`;
  }

  const lines = [`Variables for "${result.query}":`];

  result.devices.forEach((device, index) => {
    if (index > 0) {
      lines.push("", "--------------------------------------------------------------------------------");
    }

    lines.push(`Device ${index + 1}: ${getEndpointSortLabel(device.endpoint)}`);

    if (device.status === "unavailable") {
      lines.push("- variables unavailable");
      return;
    }

    if (device.variables.length === 0) {
      lines.push("- none");
      return;
    }

    for (const variable of device.variables) {
      lines.push(
        `- ${formatText(variable.name)} = ${formatText(variable.value)} | scope=${formatText(variable.scope)} | category=${formatText(variable.category)} | type=${formatText(variable.type)} | isDefault=${formatBoolean(variable.isDefault)} | owner=${formatText(variable.ownerName)}`
      );
    }
  });

  return lines.join("\n");
}

function sortVariables(variables: VariableInstance[]): VariableInstance[] {
  return [...variables].sort((left, right) => {
    const nameComparison = compareText(left.name, right.name);
    if (nameComparison !== 0) {
      return nameComparison;
    }

    return compareText(left.ownerName, right.ownerName);
  });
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

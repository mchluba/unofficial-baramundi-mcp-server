import type { VariableInstance, WindowsEndpoint } from "../baramundi/types.js";
import { AppError } from "../errors.js";
import { compareText, formatText } from "./windowsEndpointLookup.js";

export interface DevicesByVariableDataSource {
  getEndpointVariableInstancesByName(name: string): Promise<VariableInstance[]>;
  getAllWindowsEndpoints(): Promise<WindowsEndpoint[]>;
}

export interface VariableDeviceMatch {
  variable: VariableInstance;
  hostName: string;
}

export interface VariableDeviceMatchGroup {
  variableName: string;
  category: string;
  matches: VariableDeviceMatch[];
}

export interface FindDevicesByVariableResult {
  variableName: string;
  value?: string;
  groups: VariableDeviceMatchGroup[];
}

export async function findDevicesByVariable(
  rawVariableName: string,
  rawValue: string | undefined,
  dataSource: DevicesByVariableDataSource
): Promise<FindDevicesByVariableResult> {
  const variableName = rawVariableName.trim();
  if (!variableName) {
    throw new AppError({
      code: "invalid_query",
      message: "variableName must not be empty.",
      statusCode: 400
    });
  }

  const value = rawValue?.trim() ? rawValue.trim() : undefined;

  const [variables, endpoints] = await Promise.all([
    dataSource.getEndpointVariableInstancesByName(variableName),
    dataSource.getAllWindowsEndpoints()
  ]);

  const endpointById = new Map(endpoints.map((endpoint) => [endpoint.id, endpoint]));
  const filteredVariables = variables
    .filter((variable) => isExactVariableNameMatch(variable.name, variableName))
    .filter((variable) => isEndpointScope(variable.scope))
    .filter((variable) => !value || isExactVariableValueMatch(variable.value, value));

  const groups = buildGroups(filteredVariables, endpointById);

  return {
    variableName,
    value,
    groups
  };
}

export function renderDevicesByVariableResult(result: FindDevicesByVariableResult): string {
  const header = result.value
    ? `Devices with variable "${result.variableName}" and value "${result.value}":`
    : `Devices with variable "${result.variableName}":`;

  if (result.groups.length === 0) {
    return `${header}\n- none`;
  }

  const lines = [header];

  result.groups.forEach((group, index) => {
    if (index > 0) {
      lines.push("", "--------------------------------------------------------------------------------");
    }

    lines.push(
      `Variable ${index + 1}: ${formatText(group.variableName)} | category=${formatText(group.category)} | matches=${group.matches.length}`
    );

    for (const match of group.matches) {
      lines.push(
        `- hostName=${formatText(match.hostName)} | ownerName=${formatText(match.variable.ownerName)} | value=${formatText(match.variable.value)} | isDefault=${formatBoolean(match.variable.isDefault)} | scope=${formatText(match.variable.scope)} | category=${formatText(match.variable.category)} | type=${formatText(match.variable.type)}`
      );
    }
  });

  return lines.join("\n");
}

function buildGroups(
  variables: VariableInstance[],
  endpointById: Map<string, WindowsEndpoint>
): VariableDeviceMatchGroup[] {
  const groups = new Map<string, VariableDeviceMatchGroup>();

  for (const variable of variables) {
    const category = formatText(variable.category);
    const variableName = formatText(variable.name);
    const key = `${category}\u0000${variableName}`;
    const match: VariableDeviceMatch = {
      variable,
      hostName: getHostName(variable, endpointById)
    };

    const existingGroup = groups.get(key);
    if (existingGroup) {
      existingGroup.matches.push(match);
      continue;
    }

    groups.set(key, {
      variableName,
      category,
      matches: [match]
    });
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      matches: [...group.matches].sort((left, right) => {
        const hostNameComparison = compareText(left.hostName, right.hostName);
        if (hostNameComparison !== 0) {
          return hostNameComparison;
        }

        return compareText(left.variable.ownerName, right.variable.ownerName);
      })
    }))
    .sort((left, right) => {
      const categoryComparison = compareText(left.category, right.category);
      if (categoryComparison !== 0) {
        return categoryComparison;
      }

      return compareText(left.variableName, right.variableName);
    });
}

function getHostName(variable: VariableInstance, endpointById: Map<string, WindowsEndpoint>): string {
  if (variable.ownerId) {
    const endpoint = endpointById.get(variable.ownerId);
    if (endpoint) {
      return endpoint.hostName?.trim() || endpoint.displayName?.trim() || variable.ownerName?.trim() || "n/a";
    }
  }

  return variable.ownerName?.trim() || "n/a";
}

function isEndpointScope(scope: string | null | undefined): boolean {
  return normalizeText(scope) === "endpoint";
}

function isExactVariableNameMatch(
  actualVariableName: string | null | undefined,
  expectedVariableName: string
): boolean {
  return normalizeText(actualVariableName) === normalizeText(expectedVariableName);
}

function isExactVariableValueMatch(
  actualValue: string | null | undefined,
  expectedValue: string
): boolean {
  return normalizeText(actualValue) === normalizeText(expectedValue);
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\u00df/g, "ss")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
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

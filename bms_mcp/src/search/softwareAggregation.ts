import type { InstalledWindowsSoftware } from "../baramundi/types.js";
import { compareText, formatText } from "./windowsEndpointLookup.js";

export interface AggregatedSoftwareGroup {
  vendor: string;
  name: string;
  category: string;
  deviceCount: number;
  hostNames: string[];
  versions: string[];
}

export function aggregateInstalledWindowsSoftware(
  installedSoftware: InstalledWindowsSoftware[]
): AggregatedSoftwareGroup[] {
  const groups = new Map<string, AggregatedSoftwareGroup>();
  const devicesByKey = new Map<string, Set<string>>();
  const versionsByKey = new Map<string, Set<string>>();
  const hostNamesByKey = new Map<string, Set<string>>();

  for (const software of installedSoftware) {
    const vendor = normalizeTextValue(software.vendor);
    const name = normalizeTextValue(software.name);
    const category = normalizeTextValue(software.category);
    const key = `${vendor.toLowerCase()}|${name.toLowerCase()}`;

    if (!groups.has(key)) {
      groups.set(key, {
        vendor,
        name,
        category,
        deviceCount: 0,
        hostNames: [],
        versions: []
      });
      devicesByKey.set(key, new Set<string>());
      versionsByKey.set(key, new Set<string>());
      hostNamesByKey.set(key, new Set<string>());
    }

    const deviceIdentifier = normalizeTextValue(software.endpointId) || normalizeTextValue(software.endpointName);
    if (deviceIdentifier) {
      devicesByKey.get(key)?.add(deviceIdentifier);
    }

    const hostName = normalizeTextValue(software.endpointName);
    if (hostName) {
      hostNamesByKey.get(key)?.add(hostName);
    }

    const version = normalizeTextValue(software.version);
    if (version) {
      versionsByKey.get(key)?.add(version);
    }

    const currentGroup = groups.get(key);
    if (currentGroup && currentGroup.category === "n/a" && category !== "n/a") {
      currentGroup.category = category;
    }
  }

  return Array.from(groups.entries())
    .map(([key, group]) => ({
      ...group,
      deviceCount: devicesByKey.get(key)?.size ?? 0,
      hostNames: Array.from(hostNamesByKey.get(key) ?? []).sort((left, right) => compareText(left, right)),
      versions: Array.from(versionsByKey.get(key) ?? []).sort((left, right) => compareText(left, right))
    }))
    .sort((left, right) => {
      if (right.deviceCount !== left.deviceCount) {
        return right.deviceCount - left.deviceCount;
      }

      const vendorComparison = compareText(left.vendor, right.vendor);
      if (vendorComparison !== 0) {
        return vendorComparison;
      }

      return compareText(left.name, right.name);
    });
}

export function filterAggregatedSoftwareGroups(
  groups: AggregatedSoftwareGroup[],
  query: string
): AggregatedSoftwareGroup[] {
  const simplifiedQuery = simplifyText(query);

  return groups.filter((group) =>
    [group.vendor, group.name, group.category].some((value) => simplifyText(value).includes(simplifiedQuery))
  );
}

function normalizeTextValue(value: string | null | undefined): string {
  return value?.trim() || "";
}

function simplifyText(value: string): string {
  return formatText(value)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\u00df/g, "ss")
    .replace(/[^a-zA-Z0-9-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

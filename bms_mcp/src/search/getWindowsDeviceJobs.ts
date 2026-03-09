import type { JobInstance, WindowsEndpoint } from "../baramundi/types.js";
import { ensureError } from "../errors.js";
import type { Logger } from "../logger.js";
import {
  compareText,
  findMatchedWindowsEndpoints,
  formatText,
  getEndpointSortLabel
} from "./windowsEndpointLookup.js";

export interface WindowsDeviceJobsDataSource {
  searchWindowsEndpoints(query: string): Promise<WindowsEndpoint[]>;
  getJobInstancesByEndpointId(endpointId: string): Promise<JobInstance[]>;
}

export interface WindowsDeviceJobsResultItem {
  endpoint: WindowsEndpoint;
  status: "available" | "unavailable";
  jobs: JobInstance[];
}

export interface GetWindowsDeviceJobsResult {
  query: string;
  devices: WindowsDeviceJobsResultItem[];
}

export async function getWindowsDeviceJobs(
  rawQuery: string,
  dataSource: WindowsDeviceJobsDataSource,
  logger: Logger
): Promise<GetWindowsDeviceJobsResult> {
  const { query, endpoints } = await findMatchedWindowsEndpoints(rawQuery, dataSource);

  const devices = await Promise.all(
    endpoints.map(async (endpoint) => {
      try {
        const jobs = await dataSource.getJobInstancesByEndpointId(endpoint.id);
        return {
          endpoint,
          status: "available" as const,
          jobs: sortJobs(jobs)
        };
      } catch (error) {
        logger.warn("tool.get_windows_device_jobs.section_unavailable", {
          query,
          endpointId: endpoint.id,
          endpointHostName: endpoint.hostName ?? undefined,
          error: ensureError(error)
        });

        return {
          endpoint,
          status: "unavailable" as const,
          jobs: []
        };
      }
    })
  );

  return {
    query,
    devices
  };
}

export function renderWindowsDeviceJobsResult(result: GetWindowsDeviceJobsResult): string {
  if (result.devices.length === 0) {
    return `No job data found for "${result.query}".`;
  }

  const lines = [`Jobs for "${result.query}":`];

  result.devices.forEach((device, index) => {
    if (index > 0) {
      lines.push("", "--------------------------------------------------------------------------------");
    }

    lines.push(`Device ${index + 1}: ${getEndpointSortLabel(device.endpoint)}`);

    if (device.status === "unavailable") {
      lines.push("- jobs unavailable");
      return;
    }

    if (device.jobs.length === 0) {
      lines.push("- none");
      return;
    }

    for (const job of device.jobs) {
      lines.push(
        `- ${getJobLabel(job)} | jobInstanceId=${job.id} | state=${formatText(job.state)} | stateDescription=${formatText(job.stateDescription)} | start=${formatText(job.start)} | lastAction=${formatText(job.lastAction)} | success=${formatNumber(job.successfulExecutions)} | errors=${formatNumber(job.erroneousExecutions)} | retries=${formatNumber(job.retries)}`
      );
    }
  });

  return lines.join("\n");
}

function sortJobs(jobs: JobInstance[]): JobInstance[] {
  return [...jobs].sort((left, right) => {
    const lastActionComparison = compareDateDescending(left.lastAction, right.lastAction);
    if (lastActionComparison !== 0) {
      return lastActionComparison;
    }

    return compareText(getJobLabel(left), getJobLabel(right));
  });
}

function getJobLabel(job: JobInstance): string {
  return job.jobDefinitionDisplayName?.trim() || job.jobDefinitionName?.trim() || job.id;
}

function compareDateDescending(left: string | null | undefined, right: string | null | undefined): number {
  const leftTimestamp = left ? Date.parse(left) : Number.NaN;
  const rightTimestamp = right ? Date.parse(right) : Number.NaN;

  if (Number.isNaN(leftTimestamp) && Number.isNaN(rightTimestamp)) {
    return 0;
  }

  if (Number.isNaN(leftTimestamp)) {
    return 1;
  }

  if (Number.isNaN(rightTimestamp)) {
    return -1;
  }

  return rightTimestamp - leftTimestamp;
}

function formatNumber(value: number | null | undefined): string {
  return typeof value === "number" ? String(value) : "n/a";
}

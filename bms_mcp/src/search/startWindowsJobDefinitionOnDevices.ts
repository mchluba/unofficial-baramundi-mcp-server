import { ensureError } from "../errors.js";
import type { Logger } from "../logger.js";
import { formatText } from "./windowsEndpointLookup.js";
import { resolveExactWindowsEndpoints, type WindowsEndpointLookupDataSource } from "./windowsEndpointLookup.js";
import {
  getJobDefinitionWithFolderPath,
  type JobDefinitionLookupDataSource,
  type JobDefinitionWithFolderPath
} from "./jobDefinitionLookup.js";
import type { JobInstance, JobInstanceForCreation } from "../baramundi/types.js";

export interface StartWindowsJobDefinitionOnDevicesDataSource
  extends WindowsEndpointLookupDataSource,
    JobDefinitionLookupDataSource {
  createJobInstance(jobInstance: JobInstanceForCreation): Promise<JobInstance>;
}

export interface StartWindowsJobDefinitionOnDevicesResultItem {
  hostName: string;
  endpointId?: string;
  status: "started" | "failed";
  jobInstance?: JobInstance;
  error?: string;
}

export interface StartWindowsJobDefinitionOnDevicesResult {
  jobDefinition: JobDefinitionWithFolderPath;
  startIfAlreadyAssigned: boolean;
  results: StartWindowsJobDefinitionOnDevicesResultItem[];
}

export async function startWindowsJobDefinitionOnDevices(
  jobDefinitionId: string,
  hostNames: string[],
  startIfAlreadyAssigned: boolean,
  dataSource: StartWindowsJobDefinitionOnDevicesDataSource,
  logger: Logger
): Promise<StartWindowsJobDefinitionOnDevicesResult> {
  const [jobDefinition, endpointResolution] = await Promise.all([
    getJobDefinitionWithFolderPath(jobDefinitionId, dataSource),
    resolveExactWindowsEndpoints(hostNames, dataSource)
  ]);

  const results = await Promise.all(
    endpointResolution.resolvedEndpoints.map(async (endpoint) => {
      try {
        const jobInstance = await dataSource.createJobInstance({
          jobDefinitionId,
          endpointId: endpoint.id,
          startIfAlreadyAssigned
        });

        return {
          hostName: endpoint.hostName?.trim() || endpoint.displayName?.trim() || endpoint.id,
          endpointId: endpoint.id,
          status: "started" as const,
          jobInstance
        };
      } catch (error) {
        logger.warn("tool.start_windows_job_definition_on_devices.failed", {
          jobDefinitionId,
          endpointId: endpoint.id,
          endpointHostName: endpoint.hostName ?? endpoint.displayName ?? endpoint.id,
          error: ensureError(error)
        });

        return {
          hostName: endpoint.hostName?.trim() || endpoint.displayName?.trim() || endpoint.id,
          endpointId: endpoint.id,
          status: "failed" as const,
          error: ensureError(error).message
        };
      }
    })
  );

  return {
    jobDefinition,
    startIfAlreadyAssigned,
    results
  };
}

export function renderStartWindowsJobDefinitionOnDevicesResult(
  result: StartWindowsJobDefinitionOnDevicesResult
): string {
  const lines = [
    `Job start results for ${formatText(result.jobDefinition.displayName)} (${formatText(result.jobDefinition.name)}):`,
    `- jobDefinitionId: ${result.jobDefinition.id}`,
    `- folderPath: ${formatText(result.jobDefinition.folderPath)}`,
    `- startIfAlreadyAssigned: ${result.startIfAlreadyAssigned ? "true" : "false"}`
  ];

  for (const item of result.results) {
    if (item.status === "started" && item.jobInstance) {
      lines.push(
        `- ${item.hostName} | endpointId=${formatText(item.endpointId)} | status=started | jobInstanceId=${item.jobInstance.id} | state=${formatText(item.jobInstance.state)} | stateDescription=${formatText(item.jobInstance.stateDescription)}`
      );
      continue;
    }

    lines.push(
      `- ${item.hostName} | endpointId=${formatText(item.endpointId)} | status=failed | error=${formatText(item.error)}`
    );
  }

  return lines.join("\n");
}

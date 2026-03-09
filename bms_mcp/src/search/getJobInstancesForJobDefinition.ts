import type { JobInstance } from "../baramundi/types.js";
import { compareText, formatText } from "./windowsEndpointLookup.js";
import {
  getJobDefinitionWithFolderPath,
  type JobDefinitionLookupDataSource,
  type JobDefinitionWithFolderPath
} from "./jobDefinitionLookup.js";

export interface JobInstancesForDefinitionDataSource extends JobDefinitionLookupDataSource {
  getJobInstancesByJobDefinitionId(jobDefinitionId: string): Promise<JobInstance[]>;
}

export interface GetJobInstancesForJobDefinitionResult {
  jobDefinition: JobDefinitionWithFolderPath;
  jobInstances: JobInstance[];
}

export async function getJobInstancesForJobDefinition(
  jobDefinitionId: string,
  dataSource: JobInstancesForDefinitionDataSource
): Promise<GetJobInstancesForJobDefinitionResult> {
  const [jobDefinition, jobInstances] = await Promise.all([
    getJobDefinitionWithFolderPath(jobDefinitionId, dataSource),
    dataSource.getJobInstancesByJobDefinitionId(jobDefinitionId)
  ]);

  return {
    jobDefinition,
    jobInstances: [...jobInstances].sort((left, right) => {
      const lastActionComparison = compareDateDescending(left.lastAction, right.lastAction);
      if (lastActionComparison !== 0) {
        return lastActionComparison;
      }

      return compareText(left.endpointName, right.endpointName);
    })
  };
}

export function renderJobInstancesForJobDefinitionResult(
  result: GetJobInstancesForJobDefinitionResult
): string {
  const lines = [
    `Job instances for ${formatText(result.jobDefinition.displayName)} (${formatText(result.jobDefinition.name)}):`,
    `- jobDefinitionId: ${result.jobDefinition.id}`,
    `- folderPath: ${formatText(result.jobDefinition.folderPath)}`,
    `- category: ${formatText(result.jobDefinition.category)}`
  ];

  if (result.jobInstances.length === 0) {
    lines.push("- instances: none");
    return lines.join("\n");
  }

  lines.push("- instances:");
  for (const jobInstance of result.jobInstances) {
    lines.push(
      `  - ${formatText(jobInstance.endpointName)} | jobInstanceId=${jobInstance.id} | state=${formatText(jobInstance.state)} | stateDescription=${formatText(jobInstance.stateDescription)} | start=${formatText(jobInstance.start)} | lastAction=${formatText(jobInstance.lastAction)} | success=${formatNumber(jobInstance.successfulExecutions)} | errors=${formatNumber(jobInstance.erroneousExecutions)} | retries=${formatNumber(jobInstance.retries)} | delays=${formatNumber(jobInstance.delays)}`
    );
  }

  return lines.join("\n");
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
  return typeof value === "number" ? String(value) : "0";
}

import { formatText } from "./windowsEndpointLookup.js";
import type { JobInstance } from "../baramundi/types.js";

export type JobInstanceAction = "start" | "stop" | "resume";

export interface ControlJobInstanceDataSource {
  getJobInstanceById(jobInstanceId: string): Promise<JobInstance>;
  startJobInstance(jobInstanceId: string): Promise<void>;
  stopJobInstance(jobInstanceId: string): Promise<void>;
  resumeJobInstance(jobInstanceId: string): Promise<void>;
}

export interface ControlJobInstanceResult {
  action: JobInstanceAction;
  jobInstance: JobInstance;
}

export async function controlJobInstance(
  jobInstanceId: string,
  action: JobInstanceAction,
  dataSource: ControlJobInstanceDataSource
): Promise<ControlJobInstanceResult> {
  switch (action) {
    case "start":
      await dataSource.startJobInstance(jobInstanceId);
      break;
    case "stop":
      await dataSource.stopJobInstance(jobInstanceId);
      break;
    case "resume":
      await dataSource.resumeJobInstance(jobInstanceId);
      break;
  }

  return {
    action,
    jobInstance: await dataSource.getJobInstanceById(jobInstanceId)
  };
}

export function renderControlJobInstanceResult(result: ControlJobInstanceResult): string {
  return [
    `Job instance action completed: ${result.action}`,
    `- jobInstanceId: ${result.jobInstance.id}`,
    `- jobDefinitionName: ${formatText(result.jobInstance.jobDefinitionDisplayName || result.jobInstance.jobDefinitionName)}`,
    `- endpointName: ${formatText(result.jobInstance.endpointName)}`,
    `- state: ${formatText(result.jobInstance.state)}`,
    `- stateDescription: ${formatText(result.jobInstance.stateDescription)}`,
    `- start: ${formatText(result.jobInstance.start)}`,
    `- lastAction: ${formatText(result.jobInstance.lastAction)}`
  ].join("\n");
}

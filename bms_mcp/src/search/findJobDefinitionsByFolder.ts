import { formatText } from "./windowsEndpointLookup.js";
import {
  findJobDefinitionsByExactFolderQuery,
  type FindJobDefinitionsByFolderResult,
  type JobDefinitionLookupDataSource
} from "./jobDefinitionLookup.js";

export async function findJobDefinitionsByFolder(
  folderQuery: string,
  dataSource: JobDefinitionLookupDataSource
): Promise<FindJobDefinitionsByFolderResult> {
  return findJobDefinitionsByExactFolderQuery(folderQuery, dataSource);
}

export function renderJobDefinitionsByFolderResult(
  result: FindJobDefinitionsByFolderResult
): string {
  const header = result.resolvedFolderPath
    ? `Job definitions for folder "${result.resolvedFolderPath}":`
    : `Job definitions for folder "${result.folderQuery}":`;

  if (result.jobDefinitions.length === 0) {
    return `${header}\n- none`;
  }

  const lines = [header];

  for (const jobDefinition of result.jobDefinitions) {
    lines.push(
      `- ${formatText(jobDefinition.displayName)} | name=${formatText(jobDefinition.name)} | jobDefinitionId=${jobDefinition.id} | folder=${formatText(jobDefinition.folder)} | folderPath=${formatText(jobDefinition.folderPath)} | category=${formatText(jobDefinition.category)} | type=${formatText(jobDefinition.type)} | description=${formatText(jobDefinition.description)}`
    );
  }

  return lines.join("\n");
}

import { formatText } from "./windowsEndpointLookup.js";
import {
  findJobDefinitionsByQuery,
  type FindJobDefinitionsResult,
  type JobDefinitionLookupDataSource
} from "./jobDefinitionLookup.js";

export async function findJobDefinitions(
  query: string,
  folderQuery: string | undefined,
  dataSource: JobDefinitionLookupDataSource
): Promise<FindJobDefinitionsResult> {
  return findJobDefinitionsByQuery(query, folderQuery, dataSource);
}

export function renderJobDefinitionsResult(result: FindJobDefinitionsResult): string {
  const header = result.folderQuery
    ? `Job definitions for query "${result.query}" in folder "${result.folderQuery}":`
    : `Job definitions for query "${result.query}":`;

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

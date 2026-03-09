import type { JobDefinition, JobFolder } from "../baramundi/types.js";
import { AppError } from "../errors.js";
import { compareText, formatText } from "./windowsEndpointLookup.js";

export interface JobDefinitionLookupDataSource {
  getAllJobFolders(): Promise<JobFolder[]>;
  searchJobDefinitions(query: string): Promise<JobDefinition[]>;
  getJobDefinitionsByFolderId(
    folderId: string,
    query?: string,
    includeSubfolders?: boolean
  ): Promise<JobDefinition[]>;
  getJobDefinitionById(jobDefinitionId: string): Promise<JobDefinition>;
}

export interface JobDefinitionWithFolderPath extends JobDefinition {
  folderPath: string;
}

export interface FindJobDefinitionsResult {
  query: string;
  folderQuery?: string;
  jobDefinitions: JobDefinitionWithFolderPath[];
}

export interface FindJobDefinitionsByFolderResult {
  folderQuery: string;
  resolvedFolderPath?: string;
  jobDefinitions: JobDefinitionWithFolderPath[];
}

export async function findJobDefinitionsByQuery(
  rawQuery: string,
  rawFolderQuery: string | undefined,
  dataSource: JobDefinitionLookupDataSource
): Promise<FindJobDefinitionsResult> {
  const query = rawQuery.trim();
  if (!query) {
    throw new AppError({
      code: "invalid_query",
      message: "query must not be empty.",
      statusCode: 400
    });
  }

  const folderQuery = rawFolderQuery?.trim() ? rawFolderQuery.trim() : undefined;
  const folders = await dataSource.getAllJobFolders();
  const folderPathById = buildFolderPathMap(folders);

  let jobDefinitions: JobDefinition[];

  if (!folderQuery) {
    jobDefinitions = await dataSource.searchJobDefinitions(query);
  } else {
    const matchingFolderIds = findMatchingFolderIds(folders, folderPathById, folderQuery);
    if (matchingFolderIds.length === 0) {
      return {
        query,
        folderQuery,
        jobDefinitions: []
      };
    }

    jobDefinitions = (
      await Promise.all(
        matchingFolderIds.map((folderId) => dataSource.getJobDefinitionsByFolderId(folderId, query, true))
      )
    ).flat();
  }

  const dedupedJobDefinitions = dedupeJobDefinitions(jobDefinitions)
    .filter((jobDefinition) => jobDefinitionMatchesQuery(jobDefinition, query))
    .map((jobDefinition) => enrichJobDefinition(jobDefinition, folderPathById))
    .sort((left, right) => {
      const folderComparison = compareText(left.folderPath, right.folderPath);
      if (folderComparison !== 0) {
        return folderComparison;
      }

      const displayComparison = compareText(left.displayName, right.displayName);
      if (displayComparison !== 0) {
        return displayComparison;
      }

      return compareText(left.name, right.name);
    });

  return {
    query,
    folderQuery,
    jobDefinitions: dedupedJobDefinitions
  };
}

export async function getJobDefinitionWithFolderPath(
  jobDefinitionId: string,
  dataSource: JobDefinitionLookupDataSource
): Promise<JobDefinitionWithFolderPath> {
  const [jobDefinition, folders] = await Promise.all([
    dataSource.getJobDefinitionById(jobDefinitionId),
    dataSource.getAllJobFolders()
  ]);

  return enrichJobDefinition(jobDefinition, buildFolderPathMap(folders));
}

export async function findJobDefinitionsByExactFolderQuery(
  rawFolderQuery: string,
  dataSource: JobDefinitionLookupDataSource
): Promise<FindJobDefinitionsByFolderResult> {
  const folderQuery = rawFolderQuery.trim();
  if (!folderQuery) {
    throw new AppError({
      code: "invalid_query",
      message: "folderQuery must not be empty.",
      statusCode: 400
    });
  }

  const folders = await dataSource.getAllJobFolders();
  const folderPathById = buildFolderPathMap(folders);
  const matchingFolder = resolveExactFolderQuery(folderQuery, folders, folderPathById);

  if (!matchingFolder) {
    return {
      folderQuery,
      jobDefinitions: []
    };
  }

  const jobDefinitions = dedupeJobDefinitions(
    await dataSource.getJobDefinitionsByFolderId(matchingFolder.id, undefined, true)
  )
    .map((jobDefinition) => enrichJobDefinition(jobDefinition, folderPathById))
    .sort((left, right) => {
      const folderComparison = compareText(left.folderPath, right.folderPath);
      if (folderComparison !== 0) {
        return folderComparison;
      }

      const displayComparison = compareText(left.displayName, right.displayName);
      if (displayComparison !== 0) {
        return displayComparison;
      }

      return compareText(left.name, right.name);
    });

  return {
    folderQuery,
    resolvedFolderPath: folderPathById.get(matchingFolder.id) ?? formatText(matchingFolder.name),
    jobDefinitions
  };
}

function buildFolderPathMap(folders: JobFolder[]): Map<string, string> {
  const folderById = new Map<string, JobFolder>();
  for (const folder of folders) {
    folderById.set(folder.id, folder);
  }

  const pathById = new Map<string, string>();

  const resolvePath = (folderId: string): string => {
    const cached = pathById.get(folderId);
    if (cached) {
      return cached;
    }

    const folder = folderById.get(folderId);
    if (!folder) {
      return "";
    }

    const parentPath = folder.parentId ? resolvePath(folder.parentId) : "";
    const currentName = formatText(folder.name);
    const path = parentPath && parentPath !== "n/a" ? `${parentPath}/${currentName}` : currentName;
    pathById.set(folderId, path);
    return path;
  };

  for (const folder of folders) {
    resolvePath(folder.id);
  }

  return pathById;
}

function findMatchingFolderIds(
  folders: JobFolder[],
  folderPathById: Map<string, string>,
  folderQuery: string
): string[] {
  const simplifiedFolderQuery = simplifyText(folderQuery);

  return folders
    .filter((folder) => {
      const nameMatch = simplifyText(folder.name).includes(simplifiedFolderQuery);
      const pathMatch = simplifyText(folderPathById.get(folder.id)).includes(simplifiedFolderQuery);
      return nameMatch || pathMatch;
    })
    .map((folder) => folder.id);
}

function resolveExactFolderQuery(
  folderQuery: string,
  folders: JobFolder[],
  folderPathById: Map<string, string>
): JobFolder | undefined {
  const simplifiedFolderQuery = simplifyText(folderQuery);

  const exactPathMatches = folders.filter(
    (folder) => simplifyText(folderPathById.get(folder.id)) === simplifiedFolderQuery
  );
  if (exactPathMatches.length > 0) {
    return exactPathMatches[0];
  }

  const exactNameMatches = folders.filter((folder) => simplifyText(folder.name) === simplifiedFolderQuery);
  if (exactNameMatches.length === 0) {
    return undefined;
  }

  if (exactNameMatches.length > 1) {
    throw new AppError({
      code: "ambiguous_folder_match",
      message: `More than one exact folder match was found for "${folderQuery}". Use the exact full folder path instead.`,
      statusCode: 409
    });
  }

  return exactNameMatches[0];
}

function dedupeJobDefinitions(jobDefinitions: JobDefinition[]): JobDefinition[] {
  const deduped = new Map<string, JobDefinition>();

  for (const jobDefinition of jobDefinitions) {
    deduped.set(jobDefinition.id, jobDefinition);
  }

  return Array.from(deduped.values());
}

function jobDefinitionMatchesQuery(jobDefinition: JobDefinition, query: string): boolean {
  const simplifiedQuery = simplifyText(query);

  return [jobDefinition.name, jobDefinition.displayName, jobDefinition.category, jobDefinition.description, jobDefinition.comment]
    .map((value) => simplifyText(value))
    .some((value) => value.includes(simplifiedQuery));
}

function enrichJobDefinition(
  jobDefinition: JobDefinition,
  folderPathById: Map<string, string>
): JobDefinitionWithFolderPath {
  return {
    ...jobDefinition,
    folderPath: jobDefinition.folderId ? folderPathById.get(jobDefinition.folderId) ?? formatText(jobDefinition.folder) : formatText(jobDefinition.folder)
  };
}

function simplifyText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\u00df/g, "ss")
    .replace(/[^a-zA-Z0-9-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

import { OperationDefinition } from "./types.js";

const MAX_TOOL_NAME_LENGTH = 60;
const TOOL_NAME_PREFIX = "baramundi_";

const TOOL_NAME_REPLACEMENTS: ReadonlyArray<readonly [string, string]> = [
  ["maintenancewindowforlogicalgroupbyid", "mwforlgid"],
  ["cancelscheduledrestartbaramundimanagementserver", "cancelschedrestartbms"],
  ["patchlocaladminusercredentialsforwindowsendpointid", "patchlocaladmincredsforweid"],
  ["getlocaladminusercredentialsbywindowsendpointid", "getlocaladmincredsbyweid"],
  ["getmicrosoftdefenderthreatsbywindowsendpointid", "getmsdefthreatsbyweid"],
  ["getmicrosoftdefenderthreatsbylogicalgroupid", "getmsdefthreatsbylgid"],
  ["getmicrosoftdefenderstatesbywindowsendpointid", "getmsdefstatesbyweid"],
  ["getbitlockerstatesbywindowsendpointid", "getbitlockerstatesbyweid"],
  ["getinstalledwindowssoftwarebyuniversaldynamicgroupid", "getinstalledwinsoftbyudgid"],
  ["getinstalledwindowssoftwarebylogicalgroupid", "getinstalledwinsoftbylgid"],
  ["getvariableinstancesbywindowsapplicationid", "getvarinstancesbywaid"],
  ["getvariableinstancesbywindowsjobdefinitonid", "getvarinstancesbywjdid"],
  ["getindustrialendpointsbyuniversaldynamicgroupid", "getindustrialendpointsbyudgid"],
  ["universaldynamicgroupid", "udgid"]
];

function buildToolNameHash(input: string): string {
  let hash = 0;

  for (const char of input) {
    hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  }

  return hash.toString(36).slice(0, 6);
}

export function normalizeToolName(toolName: string): string {
  let shortened = toolName.startsWith(TOOL_NAME_PREFIX) ? toolName.slice(TOOL_NAME_PREFIX.length) : toolName;
  for (const [from, to] of TOOL_NAME_REPLACEMENTS) {
    shortened = shortened.replace(from, to);
  }

  if (shortened.length <= MAX_TOOL_NAME_LENGTH) {
    return shortened;
  }

  if (shortened.length > MAX_TOOL_NAME_LENGTH) {
    const hash = buildToolNameHash(toolName);
    shortened = `${shortened.slice(0, MAX_TOOL_NAME_LENGTH - hash.length - 1)}_${hash}`;
  }

  return shortened;
}

function normalizeOperations(operations: OperationDefinition[]): OperationDefinition[] {
  const seenToolNames = new Map<string, string>();

  return operations.map((operation) => {
    const normalizedToolName = normalizeToolName(operation.toolName);

    if (normalizedToolName.length > MAX_TOOL_NAME_LENGTH) {
      throw new Error(`Tool name exceeds ${MAX_TOOL_NAME_LENGTH} characters: ${normalizedToolName}`);
    }

    const existing = seenToolNames.get(normalizedToolName);
    if (existing && existing !== operation.toolName) {
      throw new Error(`Duplicate normalized tool name '${normalizedToolName}' for '${existing}' and '${operation.toolName}'.`);
    }

    seenToolNames.set(normalizedToolName, operation.toolName);

    if (normalizedToolName === operation.toolName) {
      return operation;
    }

    return {
      ...operation,
      toolName: normalizedToolName,
      originalToolName: operation.toolName
    };
  });
}

const RAW_OPERATIONS: OperationDefinition[] = [
  {
    "toolName": "baramundi_activedirectory_getadgroups",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADGroups",
    "operationId": "GetADGroups",
    "summary": "Get all AD groups",
    "description": "Get all AD groups [GET /v2.0/ADGroups]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadgroupbyid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADGroups/{id}",
    "operationId": "GetADGroupById",
    "summary": "Get information for a specific AD group",
    "description": "Get information for a specific AD group [GET /v2.0/ADGroups/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadgroupsbyadgroupid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADGroups/{adGroupId}/ADGroups",
    "operationId": "GetADGroupsByADGroupId",
    "summary": "Get AD Groups (sub groups) for a specific AD group",
    "description": "Get AD Groups (sub groups) for a specific AD group [GET /v2.0/ADGroups/{adGroupId}/ADGroups]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeIndirect"
    ],
    "pathParams": [
      "adGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadgroupsbyorgunitid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/OrgUnits/{orgUnitId}/ADGroups",
    "operationId": "GetADGroupsByOrgUnitId",
    "summary": "Gets AD groups by organization unit",
    "description": "Gets AD groups by organization unit [GET /v2.0/OrgUnits/{orgUnitId}/ADGroups]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeSubOrgUnit"
    ],
    "pathParams": [
      "orgUnitId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadobjects",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADObjects",
    "operationId": "GetADObjects",
    "summary": "Get all AD users and groups",
    "description": "Get all AD users and groups [GET /v2.0/ADObjects]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadobjectbyid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADObjects/{id}",
    "operationId": "GetADObjectById",
    "summary": "Get information for a specific AD object",
    "description": "Get information for a specific AD object [GET /v2.0/ADObjects/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadobjectmemberships",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADObjects/{id}/ADGroupMemberships",
    "operationId": "GetADObjectMemberships",
    "summary": "Get the AD groups where the specified AD object is a member",
    "description": "Get the AD groups where the specified AD object is a member [GET /v2.0/ADObjects/{id}/ADGroupMemberships]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeIndirect"
    ],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadobjectsbyadgroupid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADGroups/{adGroupId}/ADObjects",
    "operationId": "GetADObjectsByADGroupId",
    "summary": "Get AD objects for a specific AD group",
    "description": "Get AD objects for a specific AD group [GET /v2.0/ADGroups/{adGroupId}/ADObjects]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeIndirect"
    ],
    "pathParams": [
      "adGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadobjectsbyorgunitid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/OrgUnits/{orgUnitId}/ADObjects",
    "operationId": "GetADObjectsByOrgUnitId",
    "summary": "Gets all AD objects contained by a logical group",
    "description": "Gets all AD objects contained by a logical group [GET /v2.0/OrgUnits/{orgUnitId}/ADObjects]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeSubOrgUnit"
    ],
    "pathParams": [
      "orgUnitId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadusers",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADUsers",
    "operationId": "GetADUsers",
    "summary": "Get all AD users",
    "description": "Get all AD users [GET /v2.0/ADUsers]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getaduserbyid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADUsers/{id}",
    "operationId": "GetADUserById",
    "summary": "Get information for a specific AD user",
    "description": "Get information for a specific AD user [GET /v2.0/ADUsers/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadusersbyadgroupid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/ADGroups/{adGroupId}/ADUsers",
    "operationId": "GetADUsersByADGroupId",
    "summary": "Get AD Users for a specific AD group",
    "description": "Get AD Users for a specific AD group [GET /v2.0/ADGroups/{adGroupId}/ADUsers]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeIndirect"
    ],
    "pathParams": [
      "adGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getadusersbyorgunitid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/OrgUnits/{orgUnitId}/ADUsers",
    "operationId": "GetADUsersByOrgUnitId",
    "summary": "Gets AD users by organization unit",
    "description": "Gets AD users by organization unit [GET /v2.0/OrgUnits/{orgUnitId}/ADUsers]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeSubOrgUnit"
    ],
    "pathParams": [
      "orgUnitId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getorgunits",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/OrgUnits",
    "operationId": "GetOrgUnits",
    "summary": "Gets all org units",
    "description": "Gets all org units [GET /v2.0/OrgUnits]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getorgunit",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/OrgUnits/{id}",
    "operationId": "GetOrgUnit",
    "summary": "Gets an org unit by id",
    "description": "Gets an org unit by id [GET /v2.0/OrgUnits/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_activedirectory_getorgunitsbyorgunitid",
    "module": "activedirectory",
    "method": "GET",
    "path": "/v2.0/OrgUnits/{orgUnitId}/OrgUnits",
    "operationId": "GetOrgUnitsByOrgUnitId",
    "summary": "Gets all org units contained by an org unit",
    "description": "Gets all org units contained by an org unit [GET /v2.0/OrgUnits/{orgUnitId}/OrgUnits]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize",
      "includeSubOrgUnits"
    ],
    "pathParams": [
      "orgUnitId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassets",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/Assets",
    "operationId": "GetAssets",
    "summary": "Gets all assets",
    "description": "Gets all assets [GET /v2.0/Assets]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_createasset",
    "module": "assets",
    "method": "POST",
    "path": "/v2.0/Assets",
    "operationId": "CreateAsset",
    "summary": "Creates an asset",
    "description": "Creates an asset [POST /v2.0/Assets]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_assets_getasset",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/Assets/{id}",
    "operationId": "GetAsset",
    "summary": "Gets an asset by id",
    "description": "Gets an asset by id [GET /v2.0/Assets/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_updateasset",
    "module": "assets",
    "method": "PATCH",
    "path": "/v2.0/Assets/{id}",
    "operationId": "UpdateAsset",
    "summary": "Updates an asset",
    "description": "Updates an asset [PATCH /v2.0/Assets/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_assets_deleteasset",
    "module": "assets",
    "method": "DELETE",
    "path": "/v2.0/Assets/{id}",
    "operationId": "DeleteAsset",
    "summary": "Deletes an asset by id",
    "description": "Deletes an asset by id [DELETE /v2.0/Assets/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassetsassetstock",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetStock/Assets",
    "operationId": "GetAssetsAssetStock",
    "summary": "Gets assets contained by the asset stock",
    "description": "Gets assets contained by the asset stock [GET /v2.0/AssetStock/Assets]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassetsbylogicalgroup",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/Assets",
    "operationId": "GetAssetsByLogicalGroup",
    "summary": "Gets all assets contained by logical group",
    "description": "Gets all assets contained by logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/Assets]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassetsbywindowsendpoint",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/WindowsEndpoint/{endpointId}/Assets",
    "operationId": "GetAssetsByWindowsEndpoint",
    "summary": "Gets all assets contained by windows endpoint",
    "description": "Gets all assets contained by windows endpoint [GET /v2.0/WindowsEndpoint/{endpointId}/Assets]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "endpointId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassetstockfolders",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetStock/Folders",
    "operationId": "GetAssetStockFolders",
    "summary": "Gets all folders",
    "description": "Gets all folders [GET /v2.0/AssetStock/Folders]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_createassetstockfolder",
    "module": "assets",
    "method": "POST",
    "path": "/v2.0/AssetStock/Folders",
    "operationId": "CreateAssetStockFolder",
    "summary": "Creates a folder according to the specified properties",
    "description": "Creates a folder according to the specified properties [POST /v2.0/AssetStock/Folders]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_assets_getassetstockfolder",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetStock/Folders/{id}",
    "operationId": "GetAssetStockFolder",
    "summary": "Gets a folder by id",
    "description": "Gets a folder by id [GET /v2.0/AssetStock/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_updateassetstockfolder",
    "module": "assets",
    "method": "PATCH",
    "path": "/v2.0/AssetStock/Folders/{id}",
    "operationId": "UpdateAssetStockFolder",
    "summary": "Updates a folder according to the specified properties",
    "description": "Updates a folder according to the specified properties [PATCH /v2.0/AssetStock/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_assets_deleteassetstockfolder",
    "module": "assets",
    "method": "DELETE",
    "path": "/v2.0/AssetStock/Folders/{id}",
    "operationId": "DeleteAssetStockFolder",
    "summary": "Deletes a folder by id",
    "description": "Deletes a folder by id [DELETE /v2.0/AssetStock/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassetstockfoldersbyparentid",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetStock/Folders/{folderId}/Folders",
    "operationId": "GetAssetStockFoldersByParentId",
    "summary": "Gets all folders contained by a folder",
    "description": "Gets all folders contained by a folder [GET /v2.0/AssetStock/Folders/{folderId}/Folders]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "folderId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassettypefolders",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetTypes/Folders",
    "operationId": "GetAssetTypeFolders",
    "summary": "Gets all folders",
    "description": "Gets all folders [GET /v2.0/AssetTypes/Folders]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_createassettypefolder",
    "module": "assets",
    "method": "POST",
    "path": "/v2.0/AssetTypes/Folders",
    "operationId": "CreateAssetTypeFolder",
    "summary": "Creates a folder according to the specified properties",
    "description": "Creates a folder according to the specified properties [POST /v2.0/AssetTypes/Folders]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_assets_getassettypefolder",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetTypes/Folders/{id}",
    "operationId": "GetAssetTypeFolder",
    "summary": "Gets a folder by id",
    "description": "Gets a folder by id [GET /v2.0/AssetTypes/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_updateassettypefolder",
    "module": "assets",
    "method": "PATCH",
    "path": "/v2.0/AssetTypes/Folders/{id}",
    "operationId": "UpdateAssetTypeFolder",
    "summary": "Updates a folder according to the specified properties",
    "description": "Updates a folder according to the specified properties [PATCH /v2.0/AssetTypes/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_assets_deleteassettypefolder",
    "module": "assets",
    "method": "DELETE",
    "path": "/v2.0/AssetTypes/Folders/{id}",
    "operationId": "DeleteAssetTypeFolder",
    "summary": "Deletes a folder by id",
    "description": "Deletes a folder by id [DELETE /v2.0/AssetTypes/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassettypefoldersbyparentid",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetTypes/Folders/{folderId}/Folders",
    "operationId": "GetAssetTypeFoldersByParentId",
    "summary": "Gets all folders contained by a folder",
    "description": "Gets all folders contained by a folder [GET /v2.0/AssetTypes/Folders/{folderId}/Folders]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "folderId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_getassettypes",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetTypes",
    "operationId": "GetAssetTypes",
    "summary": "Gets all assets types",
    "description": "Gets all assets types [GET /v2.0/AssetTypes]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "ShowSummary",
      "Icon",
      "AdditionalProperties",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_createassettype",
    "module": "assets",
    "method": "POST",
    "path": "/v2.0/AssetTypes",
    "operationId": "CreateAssetType",
    "summary": "Creates an asset type",
    "description": "Creates an asset type [POST /v2.0/AssetTypes]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_assets_getassettype",
    "module": "assets",
    "method": "GET",
    "path": "/v2.0/AssetTypes/{id}",
    "operationId": "GetAssetType",
    "summary": "Gets an asset type by id",
    "description": "Gets an asset type by id [GET /v2.0/AssetTypes/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_assets_deleteassettype",
    "module": "assets",
    "method": "DELETE",
    "path": "/v2.0/AssetTypes/{id}",
    "operationId": "DeleteAssetType",
    "summary": "Deletes an asset type by id",
    "description": "Deletes an asset type by id [DELETE /v2.0/AssetTypes/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getbitlockerstates",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/BitLocker/WindowsEndpoints",
    "operationId": "GetBitLockerStates",
    "summary": "Get information concerning BitLocker for all windows endpoints",
    "description": "Get information concerning BitLocker for all windows endpoints [GET /v2.0/BitLocker/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getbitlockerstatesbywindowsendpointid",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/BitLocker/WindowsEndpoints/{id}",
    "operationId": "GetBitLockerStatesByWindowsEndpointId",
    "summary": "Get information concerning BitLocker for a specific windows endpoint",
    "description": "Get information concerning BitLocker for a specific windows endpoint [GET /v2.0/BitLocker/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getlocaladminusercredentialsbywindowsendpointid",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/LocalAdministrativeAccounts/WindowsEndpoints/{id}",
    "operationId": "GetLocalAdminUserCredentialsByWindowsEndpointId",
    "summary": "Get local admin account information for a specific windows endpoint",
    "description": "Get local admin account information for a specific windows endpoint [GET /v2.0/LocalAdministrativeAccounts/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_patchlocaladminusercredentialsforwindowsendpointid",
    "module": "defensecontrol",
    "method": "PATCH",
    "path": "/v2.0/LocalAdministrativeAccounts/WindowsEndpoints/{id}",
    "operationId": "PatchLocalAdminUserCredentialsForWindowsEndpointId",
    "summary": "Change the expiration date of local admin account for a specific windows endpoint. You can only patch the 'requested expiration date'. Setting the property to a date in the past will trigger the generation of new credentials on the endpoint. The requested expiration date is set until the client acknowledges the request. After acknowledging the request, the 'requested expiration date' will be set to 'null' and the 'expiration date' will contain the new expiration date. You can trigger an immediate update of the expiration date on an endpoint by using the 'TriggerUpdateOnClient' [POST] action.",
    "description": "Change the expiration date of local admin account for a specific windows endpoint. You can only patch the 'requested expiration date'. Setting the property to a date in the past will trigger the generation of new credentials on the endpoint. The requested expiration date is set until the client acknowledges the request. After acknowledging the request, the 'requested expiration date' will be set to 'null' and the 'expiration date' will contain the new expiration date. You can trigger an immediate update of the expiration date on an endpoint by using the 'TriggerUpdateOnClient' [POST] action. [PATCH /v2.0/LocalAdministrativeAccounts/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_defensecontrol_triggerupdateonclient",
    "module": "defensecontrol",
    "method": "POST",
    "path": "/v2.0/LocalAdministrativeAccounts/WindowsEndpoints/{id}/TriggerUpdateOnClient",
    "operationId": "TriggerUpdateOnClient",
    "summary": "Request a client to immediately update the expiration date of its' local administrative account. This only works if the client is online. You can specify a timeout with the 'timeout' query parameter. The default timeout is 30 seconds",
    "description": "Request a client to immediately update the expiration date of its' local administrative account. This only works if the client is online. You can specify a timeout with the 'timeout' query parameter. The default timeout is 30 seconds [POST /v2.0/LocalAdministrativeAccounts/WindowsEndpoints/{id}/TriggerUpdateOnClient]",
    "queryParams": [
      "timeout"
    ],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getmicrosoftdefenderthreats",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/MicrosoftDefender/Threats",
    "operationId": "GetMicrosoftDefenderThreats",
    "summary": "Get all threats found by Microsoft Defender",
    "description": "Get all threats found by Microsoft Defender [GET /v2.0/MicrosoftDefender/Threats]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getmicrosoftdefenderthreat",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/MicrosoftDefender/Threats/{id}",
    "operationId": "GetMicrosoftDefenderThreat",
    "summary": "Get a threat by id",
    "description": "Get a threat by id [GET /v2.0/MicrosoftDefender/Threats/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getmicrosoftdefenderthreatsbywindowsendpointid",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/MicrosoftDefender/WindowsEndpoints/{endpointId}/Threats",
    "operationId": "GetMicrosoftDefenderThreatsByWindowsEndpointId",
    "summary": "Get all threats found by Microsoft Defender for a specific windows endpoint",
    "description": "Get all threats found by Microsoft Defender for a specific windows endpoint [GET /v2.0/MicrosoftDefender/WindowsEndpoints/{endpointId}/Threats]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "endpointId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getmicrosoftdefenderthreatsbylogicalgroupid",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/MicrosoftDefender/LogicalGroups/{logicalGroupId}/Threats",
    "operationId": "GetMicrosoftDefenderThreatsByLogicalGroupId",
    "summary": "Get all threats found by Microsoft Defender for a specific logical group",
    "description": "Get all threats found by Microsoft Defender for a specific logical group [GET /v2.0/MicrosoftDefender/LogicalGroups/{logicalGroupId}/Threats]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getmicrosoftdefenderstates",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/MicrosoftDefender/WindowsEndpoints",
    "operationId": "GetMicrosoftDefenderStates",
    "summary": "Retrieves information concerning Microsoft Defender state on windows endpoints",
    "description": "Retrieves information concerning Microsoft Defender state on windows endpoints [GET /v2.0/MicrosoftDefender/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_defensecontrol_getmicrosoftdefenderstatesbywindowsendpointid",
    "module": "defensecontrol",
    "method": "GET",
    "path": "/v2.0/MicrosoftDefender/WindowsEndpoints/{id}",
    "operationId": "GetMicrosoftDefenderStatesByWindowsEndpointId",
    "summary": "Retrieves information concerning Microsoft Defender state for a single windows endpoint",
    "description": "Retrieves information concerning Microsoft Defender state for a single windows endpoint [GET /v2.0/MicrosoftDefender/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getandroidendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/AndroidEndpoints",
    "operationId": "GetAndroidEndpoints",
    "summary": "Gets all android endpoints",
    "description": "Gets all android endpoints [GET /v2.0/AndroidEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createandroidendpoint",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/AndroidEndpoints",
    "operationId": "CreateAndroidEndpoint",
    "summary": "Creates an android endpoint according to the specified properties",
    "description": "Creates an android endpoint according to the specified properties [POST /v2.0/AndroidEndpoints]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getandroidendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/AndroidEndpoints/{id}",
    "operationId": "GetAndroidEndpoint",
    "summary": "Gets an android endpoint by id",
    "description": "Gets an android endpoint by id [GET /v2.0/AndroidEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_updateandroidendpoint",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/AndroidEndpoints/{id}",
    "operationId": "UpdateAndroidEndpoint",
    "summary": "Modifies an android endpoint according to the specified properties",
    "description": "Modifies an android endpoint according to the specified properties [PATCH /v2.0/AndroidEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_deleteandroidendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/AndroidEndpoints/{id}",
    "operationId": "DeleteAndroidEndpoint",
    "summary": "Deletes an endpoint by id",
    "description": "Deletes an endpoint by id [DELETE /v2.0/AndroidEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getandroidendpointsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/AndroidEndpoints",
    "operationId": "GetAndroidEndpointsByLogicalGroupId",
    "summary": "Gets all android endpoints contained by a logical group",
    "description": "Gets all android endpoints contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/AndroidEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getandroidendpointsbystaticgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/AndroidEndpoints",
    "operationId": "GetAndroidEndpointsByStaticGroupId",
    "summary": "Gets all android endpoints contained by a static group",
    "description": "Gets all android endpoints contained by a static group [GET /v2.0/StaticGroups/{staticGroupId}/AndroidEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getandroidendpointsbyadobjectid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/ADUsers/{adUserId}/AndroidEndpoints",
    "operationId": "GetAndroidEndpointsByADObjectId",
    "summary": "Gets all android endpoints assigned to a specific registered user",
    "description": "Gets all android endpoints assigned to a specific registered user [GET /v2.0/ADUsers/{adUserId}/AndroidEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "adUserId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getandroidendpointsbyuniversaldynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/AndroidEndpoints",
    "operationId": "GetAndroidEndpointsByUniversalDynamicGroupId",
    "summary": "Gets all android endpoints contained by a universal dynamic group",
    "description": "Gets all android endpoints contained by a universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/AndroidEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_startandroidendpointenrollment",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/AndroidEndpoints/{id}/StartEnrollment",
    "operationId": "StartAndroidEndpointEnrollment",
    "summary": "Provides functionality to trigger enrollment state of a Android endpoint.By specifying an e-mail recipient, you can also have a corresponding e-mail with the enrollment information sent automatically.The EmailLanguageId holds the identifier of the email template, which will be used for the email enrollment message sent to the recipient.By default “de-DE” and “en-US” are available. If this property is not set, the Email template with the Id “en-US” will be used.",
    "description": "Provides functionality to trigger enrollment state of a Android endpoint.By specifying an e-mail recipient, you can also have a corresponding e-mail with the enrollment information sent automatically.The EmailLanguageId holds the identifier of the email template, which will be used for the email enrollment message sent to the recipient.By default “de-DE” and “en-US” are available. If this property is not set, the Email template with the Id “en-US” will be used. [POST /v2.0/AndroidEndpoints/{id}/StartEnrollment]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/Endpoints",
    "operationId": "GetEndpoints",
    "summary": "Gets all endpoints",
    "description": "Gets all endpoints [GET /v2.0/Endpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/Endpoints/{id}",
    "operationId": "GetEndpoint",
    "summary": "Gets an endpoint by id",
    "description": "Gets an endpoint by id [GET /v2.0/Endpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_deleteendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/Endpoints/{id}",
    "operationId": "DeleteEndpoint",
    "summary": "Deletes an endpoint by id",
    "description": "Deletes an endpoint by id [DELETE /v2.0/Endpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getendpointsbyadobjectid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/ADUsers/{adUserId}/Endpoints",
    "operationId": "GetEndpointsByADObjectId",
    "summary": "Gets all endpoints assigned to a specific registered user",
    "description": "Gets all endpoints assigned to a specific registered user [GET /v2.0/ADUsers/{adUserId}/Endpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "adUserId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getendpointsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/Endpoints",
    "operationId": "GetEndpointsByLogicalGroupId",
    "summary": "Gets all endpoints contained by a logical group",
    "description": "Gets all endpoints contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/Endpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getendpointsbystaticgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/Endpoints",
    "operationId": "GetEndpointsByStaticGroupId",
    "summary": "Gets all endpoints contained by a static group",
    "description": "Gets all endpoints contained by a static group [GET /v2.0/StaticGroups/{staticGroupId}/Endpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getendpointsbydynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/DynamicGroups/{dynamicGroupId}/Endpoints",
    "operationId": "GetEndpointsByDynamicGroupId",
    "summary": "Gets all endpoints contained by a dynamic group",
    "description": "Gets all endpoints contained by a dynamic group [GET /v2.0/DynamicGroups/{dynamicGroupId}/Endpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "dynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getendpointsbyuniversaldynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/Endpoints",
    "operationId": "GetEndpointsByUniversalDynamicGroupId",
    "summary": "Gets all endpoints contained by a universal dynamic group",
    "description": "Gets all endpoints contained by a universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/Endpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getmaintenancewindowforendpointbyid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/Endpoints/{id}/MaintenanceWindow",
    "operationId": "GetMaintenanceWindowForEndpointById",
    "summary": "Gets the maintenance window of the endpoint",
    "description": "Gets the maintenance window of the endpoint [GET /v2.0/Endpoints/{id}/MaintenanceWindow]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createmaintenancewindowforendpointbyid",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/Endpoints/{id}/MaintenanceWindow",
    "operationId": "CreateMaintenanceWindowForEndpointById",
    "summary": "Creates a maintenance window for the endpoint",
    "description": "Creates a maintenance window for the endpoint [POST /v2.0/Endpoints/{id}/MaintenanceWindow]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_updatemaintenancewindowforendpointbyid",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/Endpoints/{id}/MaintenanceWindow",
    "operationId": "UpdateMaintenanceWindowForEndpointById",
    "summary": "Updates the maintenance window of the endpoint",
    "description": "Updates the maintenance window of the endpoint [PATCH /v2.0/Endpoints/{id}/MaintenanceWindow]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_deletemaintenancewindowforendpointbyid",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/Endpoints/{id}/MaintenanceWindow",
    "operationId": "DeleteMaintenanceWindowForEndpointById",
    "summary": "Deletes the maintenance window of the endpoint",
    "description": "Deletes the maintenance window of the endpoint [DELETE /v2.0/Endpoints/{id}/MaintenanceWindow]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getindustrialendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/IndustrialEndpoints",
    "operationId": "GetIndustrialEndpoints",
    "summary": "Gets all industrial endpoints",
    "description": "Gets all industrial endpoints [GET /v2.0/IndustrialEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createindustrialendpoint",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/IndustrialEndpoints",
    "operationId": "CreateIndustrialEndpoint",
    "summary": "Creates an industrial endpoint according to the specified properties",
    "description": "Creates an industrial endpoint according to the specified properties [POST /v2.0/IndustrialEndpoints]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getindustrialendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/IndustrialEndpoints/{id}",
    "operationId": "GetIndustrialEndpoint",
    "summary": "Gets an industrial endpoint by id",
    "description": "Gets an industrial endpoint by id [GET /v2.0/IndustrialEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_updateindustrialendpoint",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/IndustrialEndpoints/{id}",
    "operationId": "UpdateIndustrialEndpoint",
    "summary": "Updates an industrial endpoint according to the specified properties",
    "description": "Updates an industrial endpoint according to the specified properties [PATCH /v2.0/IndustrialEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_deleteindustrialendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/IndustrialEndpoints/{id}",
    "operationId": "DeleteIndustrialEndpoint",
    "summary": "Deletes an endpoint by id",
    "description": "Deletes an endpoint by id [DELETE /v2.0/IndustrialEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getindustrialendpointsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/IndustrialEndpoints",
    "operationId": "GetIndustrialEndpointsByLogicalGroupId",
    "summary": "Gets all industrial endpoints contained by a logical group",
    "description": "Gets all industrial endpoints contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/IndustrialEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getindustrialendpointsbystaticgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/IndustrialEndpoints",
    "operationId": "GetIndustrialEndpointsByStaticGroupId",
    "summary": "Gets all industrial endpoints contained by a static group",
    "description": "Gets all industrial endpoints contained by a static group [GET /v2.0/StaticGroups/{staticGroupId}/IndustrialEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getindustrialendpointsbyuniversaldynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/IndustrialEndpoints",
    "operationId": "GetIndustrialEndpointsByUniversalDynamicGroupId",
    "summary": "Gets all industrial endpoints contained by a universal dynamic group",
    "description": "Gets all industrial endpoints contained by a universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/IndustrialEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getiosendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/IosEndpoints",
    "operationId": "GetIOSEndpoints",
    "summary": "Gets all iOS endpoints",
    "description": "Gets all iOS endpoints [GET /v2.0/IosEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createiosendpoint",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/IosEndpoints",
    "operationId": "CreateIOSEndpoint",
    "summary": "Creates an iOS endpoint according to the specified properties",
    "description": "Creates an iOS endpoint according to the specified properties [POST /v2.0/IosEndpoints]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getiosendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/IosEndpoints/{id}",
    "operationId": "GetIOSEndpoint",
    "summary": "Gets an iOS endpoint by id",
    "description": "Gets an iOS endpoint by id [GET /v2.0/IosEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_updateiosendpoint",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/IosEndpoints/{id}",
    "operationId": "UpdateIOSEndpoint",
    "summary": "Modifies an iOS endpoint according to the specified properties",
    "description": "Modifies an iOS endpoint according to the specified properties [PATCH /v2.0/IosEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_deleteiosendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/IosEndpoints/{id}",
    "operationId": "DeleteIOSEndpoint",
    "summary": "Deletes an endpoint by id",
    "description": "Deletes an endpoint by id [DELETE /v2.0/IosEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getiosendpointsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/IosEndpoints",
    "operationId": "GetIOSEndpointsByLogicalGroupId",
    "summary": "Gets all iOS endpoints contained by a logical group",
    "description": "Gets all iOS endpoints contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/IosEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getiosendpointsbystaticgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/IosEndpoints",
    "operationId": "GetIOSEndpointsByStaticGroupId",
    "summary": "Gets all iOS endpoints contained by a static group",
    "description": "Gets all iOS endpoints contained by a static group [GET /v2.0/StaticGroups/{staticGroupId}/IosEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getiosendpointsbyadobjectid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/ADUsers/{adUserId}/IosEndpoints",
    "operationId": "GetIOSEndpointsByADObjectId",
    "summary": "Gets all iOS endpoints assigned to a specific registered user",
    "description": "Gets all iOS endpoints assigned to a specific registered user [GET /v2.0/ADUsers/{adUserId}/IosEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "adUserId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getiosendpointsbyuniversaldynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/IosEndpoints",
    "operationId": "GetIOSEndpointsByUniversalDynamicGroupId",
    "summary": "Gets all iOS endpoints contained by a universal dynamic group",
    "description": "Gets all iOS endpoints contained by a universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/IosEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_startiosendpointenrollment",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/IosEndpoints/{id}/StartEnrollment",
    "operationId": "StartIosEndpointEnrollment",
    "summary": "Provides functionality to trigger enrollment state of a iOS endpoint.By specifying an e-mail recipient, you can also have a corresponding e-mail with the enrollment information sent automatically.The EmailLanguageId holds the identifier of the email template, which will be used for the email enrollment message sent to the recipient.By default “de-DE” and “en-US” are available. If this property is not set, the Email template with the Id “en-US” will be used.",
    "description": "Provides functionality to trigger enrollment state of a iOS endpoint.By specifying an e-mail recipient, you can also have a corresponding e-mail with the enrollment information sent automatically.The EmailLanguageId holds the identifier of the email template, which will be used for the email enrollment message sent to the recipient.By default “de-DE” and “en-US” are available. If this property is not set, the Email template with the Id “en-US” will be used. [POST /v2.0/IosEndpoints/{id}/StartEnrollment]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getlinuxendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LinuxEndpoints",
    "operationId": "GetLinuxEndpoints",
    "summary": "Gets all Linux endpoints",
    "description": "Gets all Linux endpoints [GET /v2.0/LinuxEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createlinuxendpoint",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/LinuxEndpoints",
    "operationId": "CreateLinuxEndpoint",
    "summary": "Creates a Linux endpoint according to the specified properties",
    "description": "Creates a Linux endpoint according to the specified properties [POST /v2.0/LinuxEndpoints]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getlinuxendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LinuxEndpoints/{id}",
    "operationId": "GetLinuxEndpoint",
    "summary": "Gets a Linux endpoint by ID",
    "description": "Gets a Linux endpoint by ID [GET /v2.0/LinuxEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_deletelinuxendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/LinuxEndpoints/{id}",
    "operationId": "DeleteLinuxEndpoint",
    "summary": "Deletes an endpoint by ID",
    "description": "Deletes an endpoint by ID [DELETE /v2.0/LinuxEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_updatelinuxendpoint",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/LinuxEndpoints/{id}",
    "operationId": "UpdateLinuxEndpoint",
    "summary": "Updates a Linux endpoint according to the specified properties",
    "description": "Updates a Linux endpoint according to the specified properties [PATCH /v2.0/LinuxEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getlinuxendpointsbyadobjectid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/ADUsers/{adUserId}/LinuxEndpoints",
    "operationId": "GetLinuxEndpointsByADObjectId",
    "summary": "Gets all Linux endpoints assigned to a specific AD user",
    "description": "Gets all Linux endpoints assigned to a specific AD user [GET /v2.0/ADUsers/{adUserId}/LinuxEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "adUserId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getlinuxendpointsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/LinuxEndpoints",
    "operationId": "GetLinuxEndpointsByLogicalGroupId",
    "summary": "Gets all Linux endpoints contained by a logical group",
    "description": "Gets all Linux endpoints contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/LinuxEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getlinuxendpointsbystaticgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/LinuxEndpoints",
    "operationId": "GetLinuxEndpointsByStaticGroupId",
    "summary": "Gets all Linux endpoints contained by a static group",
    "description": "Gets all Linux endpoints contained by a static group [GET /v2.0/StaticGroups/{staticGroupId}/LinuxEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getlinuxendpointsbyuniversaldynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/LinuxEndpoints",
    "operationId": "GetLinuxEndpointsByUniversalDynamicGroupId",
    "summary": "Gets all Linux endpoints contained by a universal dynamic group",
    "description": "Gets all Linux endpoints contained by a universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/LinuxEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getlogicalgroups",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups",
    "operationId": "GetLogicalGroups",
    "summary": "Gets all logical groups",
    "description": "Gets all logical groups [GET /v2.0/LogicalGroups]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Dip",
      "Domain",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createlogicalgroup",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/LogicalGroups",
    "operationId": "CreateLogicalGroup",
    "summary": "Creates a logical group according to the specified properties",
    "description": "Creates a logical group according to the specified properties [POST /v2.0/LogicalGroups]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getlogicalgroup",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{id}",
    "operationId": "GetLogicalGroup",
    "summary": "Gets a logical group by id",
    "description": "Gets a logical group by id [GET /v2.0/LogicalGroups/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_updatelogicalgroup",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/LogicalGroups/{id}",
    "operationId": "UpdateLogicalGroup",
    "summary": "Updates a logical group according to the specified properties",
    "description": "Updates a logical group according to the specified properties [PATCH /v2.0/LogicalGroups/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_deletelogicalgroup",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/LogicalGroups/{id}",
    "operationId": "DeleteLogicalGroup",
    "summary": "Deletes a logical group by id. Group must be empty in order to be deleted",
    "description": "Deletes a logical group by id. Group must be empty in order to be deleted [DELETE /v2.0/LogicalGroups/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getlogicalgroupsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/LogicalGroups",
    "operationId": "GetLogicalGroupsByLogicalGroupId",
    "summary": "Gets all logical groups contained by a logical group",
    "description": "Gets all logical groups contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/LogicalGroups]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Dip",
      "Domain",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getmaintenancewindowforlogicalgroupbyid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{id}/MaintenanceWindow",
    "operationId": "GetMaintenanceWindowForLogicalGroupById",
    "summary": "Gets the maintenance window of the logical group",
    "description": "Gets the maintenance window of the logical group [GET /v2.0/LogicalGroups/{id}/MaintenanceWindow]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createmaintenancewindowforlogicalgroupbyid",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/LogicalGroups/{id}/MaintenanceWindow",
    "operationId": "CreateMaintenanceWindowForLogicalGroupById",
    "summary": "Creates a maintenance window for the logical group",
    "description": "Creates a maintenance window for the logical group [POST /v2.0/LogicalGroups/{id}/MaintenanceWindow]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_updatemaintenancewindowforlogicalgroupbyid",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/LogicalGroups/{id}/MaintenanceWindow",
    "operationId": "UpdateMaintenanceWindowForLogicalGroupById",
    "summary": "Updates the maintenance window of the logical group",
    "description": "Updates the maintenance window of the logical group [PATCH /v2.0/LogicalGroups/{id}/MaintenanceWindow]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_deletemaintenancewindowforlogicalgroupbyid",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/LogicalGroups/{id}/MaintenanceWindow",
    "operationId": "DeleteMaintenanceWindowForLogicalGroupById",
    "summary": "Deletes the maintenance window of the logical group",
    "description": "Deletes the maintenance window of the logical group [DELETE /v2.0/LogicalGroups/{id}/MaintenanceWindow]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getmacendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/MacEndpoints",
    "operationId": "GetMacEndpoints",
    "summary": "Gets all macOS endpoints",
    "description": "Gets all macOS endpoints [GET /v2.0/MacEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createmacendpoint",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/MacEndpoints",
    "operationId": "CreateMacEndpoint",
    "summary": "Creates an mac endpoint according to the specified properties",
    "description": "Creates an mac endpoint according to the specified properties [POST /v2.0/MacEndpoints]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getmacendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/MacEndpoints/{id}",
    "operationId": "GetMacEndpoint",
    "summary": "Gets an macOS endpoint by id",
    "description": "Gets an macOS endpoint by id [GET /v2.0/MacEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_updatemacendpoint",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/MacEndpoints/{id}",
    "operationId": "UpdateMacEndpoint",
    "summary": "Updates an mac endpoint according to the specified properties",
    "description": "Updates an mac endpoint according to the specified properties [PATCH /v2.0/MacEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_deletemacendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/MacEndpoints/{id}",
    "operationId": "DeleteMacEndpoint",
    "summary": "Deletes an endpoint by id",
    "description": "Deletes an endpoint by id [DELETE /v2.0/MacEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getmacendpointsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/MacEndpoints",
    "operationId": "GetMacEndpointsByLogicalGroupId",
    "summary": "Gets all macOS endpoints contained by a logical group",
    "description": "Gets all macOS endpoints contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/MacEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getmacendpointsbystaticgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/MacEndpoints",
    "operationId": "GetMacEndpointsByStaticGroupId",
    "summary": "Gets all macOS endpoints contained by a static group",
    "description": "Gets all macOS endpoints contained by a static group [GET /v2.0/StaticGroups/{staticGroupId}/MacEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getmacendpointsbyadobjectid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/ADUsers/{adUserId}/MacEndpoints",
    "operationId": "GetMacEndpointsByADObjectId",
    "summary": "Gets all macOS endpoints assigned to a specific registered user",
    "description": "Gets all macOS endpoints assigned to a specific registered user [GET /v2.0/ADUsers/{adUserId}/MacEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "adUserId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getmacendpointsbyuniversaldynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/MacEndpoints",
    "operationId": "GetMacEndpointsByUniversalDynamicGroupId",
    "summary": "Gets all macOS endpoints contained by a universal dynamic group",
    "description": "Gets all macOS endpoints contained by a universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/MacEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_startmacendpointenrollment",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/MacEndpoints/{id}/StartEnrollment",
    "operationId": "StartMacEndpointEnrollment",
    "summary": "Provides functionality to trigger enrollment state of a mac endpoint.By specifying an e-mail recipient, you can also have a corresponding e-mail with the enrollment information sent automatically.The EmailLanguageId holds the identifier of the email template, which will be used for the email enrollment message sent to the recipient.By default “de-DE” and “en-US” are available. If this property is not set, the Email template with the Id “en-US” will be used.",
    "description": "Provides functionality to trigger enrollment state of a mac endpoint.By specifying an e-mail recipient, you can also have a corresponding e-mail with the enrollment information sent automatically.The EmailLanguageId holds the identifier of the email template, which will be used for the email enrollment message sent to the recipient.By default “de-DE” and “en-US” are available. If this property is not set, the Email template with the Id “en-US” will be used. [POST /v2.0/MacEndpoints/{id}/StartEnrollment]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getnetworkendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/NetworkEndpoints",
    "operationId": "GetNetworkEndpoints",
    "summary": "Gets all network endpoints",
    "description": "Gets all network endpoints [GET /v2.0/NetworkEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createnetworkendpoint",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/NetworkEndpoints",
    "operationId": "CreateNetworkEndpoint",
    "summary": "Creates a network endpoint",
    "description": "Creates a network endpoint [POST /v2.0/NetworkEndpoints]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getnetworkendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/NetworkEndpoints/{id}",
    "operationId": "GetNetworkEndpoint",
    "summary": "Gets a network endpoint by id",
    "description": "Gets a network endpoint by id [GET /v2.0/NetworkEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_deletenetworkendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/NetworkEndpoints/{id}",
    "operationId": "DeleteNetworkEndpoint",
    "summary": "Deletes an endpoint by id",
    "description": "Deletes an endpoint by id [DELETE /v2.0/NetworkEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_updatenetworkendpoint",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/NetworkEndpoints/{id}",
    "operationId": "UpdateNetworkEndpoint",
    "summary": "Updates an network endpoint",
    "description": "Updates an network endpoint [PATCH /v2.0/NetworkEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getnetworkendpointsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/NetworkEndpoints",
    "operationId": "GetNetworkEndpointsByLogicalGroupId",
    "summary": "Gets all network endpoints contained by a logical group",
    "description": "Gets all network endpoints contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/NetworkEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getnetworkendpointsbystaticgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/NetworkEndpoints",
    "operationId": "GetNetworkEndpointsByStaticGroupId",
    "summary": "Gets all network endpoints contained by a static group",
    "description": "Gets all network endpoints contained by a static group [GET /v2.0/StaticGroups/{staticGroupId}/NetworkEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getnetworkendpointsbyuniversaldynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/NetworkEndpoints",
    "operationId": "GetNetworkEndpointsByUniversalDynamicGroupId",
    "summary": "Gets all network endpoints contained by a universal dynamic group",
    "description": "Gets all network endpoints contained by a universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/NetworkEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getallunmanagedendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UnmanagedEndpoints",
    "operationId": "GetAllUnmanagedEndpoints",
    "summary": "Gets all unmanaged endpoints",
    "description": "Gets all unmanaged endpoints [GET /v2.0/UnmanagedEndpoints]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getunmanagedendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UnmanagedEndpoints/{id}",
    "operationId": "GetUnmanagedEndpoint",
    "summary": "Gets unmanaged endpoint with the given id",
    "description": "Gets unmanaged endpoint with the given id [GET /v2.0/UnmanagedEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_deleteunmanagedendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/UnmanagedEndpoints/{id}",
    "operationId": "DeleteUnmanagedEndpoint",
    "summary": "Deletes unmanaged endpoint with the given id",
    "description": "Deletes unmanaged endpoint with the given id [DELETE /v2.0/UnmanagedEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getwindowsendpoints",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/WindowsEndpoints",
    "operationId": "GetWindowsEndpoints",
    "summary": "Gets all windows endpoints",
    "description": "Gets all windows endpoints [GET /v2.0/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Domain",
      "EntraIdDeviceId",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_createwindowsendpoint",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/WindowsEndpoints",
    "operationId": "CreateWindowsEndpoint",
    "summary": "Creates a windows endpoint",
    "description": "Creates a windows endpoint [POST /v2.0/WindowsEndpoints]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_getwindowsendpoint",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/WindowsEndpoints/{id}",
    "operationId": "GetWindowsEndpoint",
    "summary": "Gets a windows endpoint by id",
    "description": "Gets a windows endpoint by id [GET /v2.0/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_updatewindowsendpoint",
    "module": "endpoints",
    "method": "PATCH",
    "path": "/v2.0/WindowsEndpoints/{id}",
    "operationId": "UpdateWindowsEndpoint",
    "summary": "Updates an windows endpoint",
    "description": "Updates an windows endpoint [PATCH /v2.0/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_deletewindowsendpoint",
    "module": "endpoints",
    "method": "DELETE",
    "path": "/v2.0/WindowsEndpoints/{id}",
    "operationId": "DeleteWindowsEndpoint",
    "summary": "Deletes an endpoint by id",
    "description": "Deletes an endpoint by id [DELETE /v2.0/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_startwindowsendpointenrollment",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/WindowsEndpoints/{id}/StartEnrollment",
    "operationId": "StartWindowsEndpointEnrollment",
    "summary": "Provides functionality to trigger enrollment state of a Windows endpoint. This means the endpoint will be set to Internet mode, the public key (if existing) is deleted and the enrollment data is generated / overwritten. By specifying an e-mail recipient, you can also have a corresponding e-mail with the enrollment information sent automatically.",
    "description": "Provides functionality to trigger enrollment state of a Windows endpoint. This means the endpoint will be set to Internet mode, the public key (if existing) is deleted and the enrollment data is generated / overwritten. By specifying an e-mail recipient, you can also have a corresponding e-mail with the enrollment information sent automatically. [POST /v2.0/WindowsEndpoints/{id}/StartEnrollment]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_endpoints_triggerinstallationviaintune",
    "module": "endpoints",
    "method": "POST",
    "path": "/v2.0/WindowsEndpoints/{id}/TriggerInstallationViaIntune",
    "operationId": "TriggerInstallationViaIntune",
    "summary": "Provides functionality to trigger the installation and the enrollment of the baramundi Management Agent on a Windows endpoint, which is managed with Intune.Co-management must be configured for this operation.",
    "description": "Provides functionality to trigger the installation and the enrollment of the baramundi Management Agent on a Windows endpoint, which is managed with Intune.Co-management must be configured for this operation. [POST /v2.0/WindowsEndpoints/{id}/TriggerInstallationViaIntune]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getwindowsendpointsbyadobjectid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/ADUsers/{adUserId}/WindowsEndpoints",
    "operationId": "GetWindowsEndpointsByADObjectId",
    "summary": "Gets all windows endpoints assigned to a specific registered user",
    "description": "Gets all windows endpoints assigned to a specific registered user [GET /v2.0/ADUsers/{adUserId}/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Domain",
      "EntraIdDeviceId",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "adUserId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getwindowsendpointsbylogicalgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/WindowsEndpoints",
    "operationId": "GetWindowsEndpointsByLogicalGroupId",
    "summary": "Gets all windows endpoints contained by a logical group",
    "description": "Gets all windows endpoints contained by a logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Domain",
      "EntraIdDeviceId",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getwindowsendpointsbystaticgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/WindowsEndpoints",
    "operationId": "GetWindowsEndpointsByStaticGroupId",
    "summary": "Gets all windows endpoints contained by a static group",
    "description": "Gets all windows endpoints contained by a static group [GET /v2.0/StaticGroups/{staticGroupId}/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Domain",
      "EntraIdDeviceId",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getwindowsendpointsbydynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/DynamicGroups/{dynamicGroupId}/WindowsEndpoints",
    "operationId": "GetWindowsEndpointsByDynamicGroupId",
    "summary": "Gets all windows endpoints contained by a dynamic group",
    "description": "Gets all windows endpoints contained by a dynamic group [GET /v2.0/DynamicGroups/{dynamicGroupId}/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Domain",
      "EntraIdDeviceId",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "dynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_endpoints_getwindowsendpointsbyuniversaldynamicgroupid",
    "module": "endpoints",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/WindowsEndpoints",
    "operationId": "GetWindowsEndpointsByUniversalDynamicGroupId",
    "summary": "Gets all windows endpoints contained by a universal dynamic group",
    "description": "Gets all windows endpoints contained by a universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Domain",
      "EntraIdDeviceId",
      "DisplayName",
      "Page",
      "PageSize",
      "HostName"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getfolders",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/Folders",
    "operationId": "GetFolders",
    "summary": "Gets all folders",
    "description": "Gets all folders [GET /v2.0/Folders]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_createfolder",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/Folders",
    "operationId": "CreateFolder",
    "summary": "Creates a folder according to the specified properties",
    "description": "Creates a folder according to the specified properties [POST /v2.0/Folders]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_jobs_getfolder",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/Folders/{id}",
    "operationId": "GetFolder",
    "summary": "Gets a folder by id",
    "description": "Gets a folder by id [GET /v2.0/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_updatefolder",
    "module": "jobs",
    "method": "PATCH",
    "path": "/v2.0/Folders/{id}",
    "operationId": "UpdateFolder",
    "summary": "Updates a folder according to the specified properties",
    "description": "Updates a folder according to the specified properties [PATCH /v2.0/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_jobs_deletefolder",
    "module": "jobs",
    "method": "DELETE",
    "path": "/v2.0/Folders/{id}",
    "operationId": "DeleteFolder",
    "summary": "Deletes a folder by id",
    "description": "Deletes a folder by id [DELETE /v2.0/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getfoldersbyfolderid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/Folders/{folderId}/Folders",
    "operationId": "GetFoldersByFolderId",
    "summary": "Gets all folders contained by a folder",
    "description": "Gets all folders contained by a folder [GET /v2.0/Folders/{folderId}/Folders]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "folderId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getjobdefinitions",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/JobDefinitions",
    "operationId": "GetJobDefinitions",
    "summary": "Gets all job definitions",
    "description": "Gets all job definitions [GET /v2.0/JobDefinitions]",
    "queryParams": [
      "Name",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getjobdefinition",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/JobDefinitions/{id}",
    "operationId": "GetJobDefinition",
    "summary": "Gets a job definition by id",
    "description": "Gets a job definition by id [GET /v2.0/JobDefinitions/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getjobdefinitionsbyfolderid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/Folders/{folderId}/JobDefinitions",
    "operationId": "GetJobDefinitionsByFolderId",
    "summary": "Gets all job definitions contained in the specified folder",
    "description": "Gets all job definitions contained in the specified folder [GET /v2.0/Folders/{folderId}/JobDefinitions]",
    "queryParams": [
      "Name",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "folderId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_createjobinstance",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/JobInstances",
    "operationId": "CreateJobInstance",
    "summary": "Assigns a job definition to an endpoint",
    "description": "Assigns a job definition to an endpoint [POST /v2.0/JobInstances]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_jobs_getjobinstances",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/JobInstances",
    "operationId": "GetJobInstances",
    "summary": "Gets all job instances",
    "description": "Gets all job instances [GET /v2.0/JobInstances]",
    "queryParams": [
      "EndpointType",
      "LastAction",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getjobinstance",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/JobInstances/{id}",
    "operationId": "GetJobInstance",
    "summary": "Gets a job instance by id",
    "description": "Gets a job instance by id [GET /v2.0/JobInstances/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_deletejobinstance",
    "module": "jobs",
    "method": "DELETE",
    "path": "/v2.0/JobInstances/{id}",
    "operationId": "DeleteJobInstance",
    "summary": "Deletes a job instance by id",
    "description": "Deletes a job instance by id [DELETE /v2.0/JobInstances/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_startjobinstance",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/JobInstances/{id}/Start",
    "operationId": "StartJobInstance",
    "summary": "Starts a job instance",
    "description": "Starts a job instance [POST /v2.0/JobInstances/{id}/Start]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_stopjobinstance",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/JobInstances/{id}/Stop",
    "operationId": "StopJobInstance",
    "summary": "Stops a job instance",
    "description": "Stops a job instance [POST /v2.0/JobInstances/{id}/Stop]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_resumejobinstance",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/JobInstances/{id}/Resume",
    "operationId": "ResumeJobInstance",
    "summary": "Resumes a job instance for windows devices",
    "description": "Resumes a job instance for windows devices [POST /v2.0/JobInstances/{id}/Resume]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getjobinstancesbyjobdefinitionid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/JobDefinitions/{jobDefinitionId}/JobInstances",
    "operationId": "GetJobInstancesByJobDefinitionId",
    "summary": "Gets all job instances by job definition id",
    "description": "Gets all job instances by job definition id [GET /v2.0/JobDefinitions/{jobDefinitionId}/JobInstances]",
    "queryParams": [
      "EndpointType",
      "LastAction",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "jobDefinitionId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getjobinstancesbyendpointid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/Endpoints/{endpointId}/JobInstances",
    "operationId": "GetJobInstancesByEndpointId",
    "summary": "Gets all job instances assigned to a specific endpoint",
    "description": "Gets all job instances assigned to a specific endpoint [GET /v2.0/Endpoints/{endpointId}/JobInstances]",
    "queryParams": [
      "LastAction",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "endpointId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getjobinstancesbylogicalgroupid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/JobInstances",
    "operationId": "GetJobInstancesByLogicalGroupId",
    "summary": "Gets all job instances assigned to endpoints contained by a specific logical group",
    "description": "Gets all job instances assigned to endpoints contained by a specific logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/JobInstances]",
    "queryParams": [
      "JobDefinitionId",
      "LastAction",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_assignjobdefinitiontologicalgroup",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/AssignJobDefinition",
    "operationId": "AssignJobDefinitionToLogicalGroup",
    "summary": "Assigns a job definition to endpoints contained by the specified logical group",
    "description": "Assigns a job definition to endpoints contained by the specified logical group [POST /v2.0/LogicalGroups/{logicalGroupId}/AssignJobDefinition]",
    "queryParams": [],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_jobs_getjobinstancesbystaticgroupid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/StaticGroups/{staticGroupId}/JobInstances",
    "operationId": "GetJobInstancesByStaticGroupId",
    "summary": "Gets all job instances assigned to endpoints contained by a specific static group",
    "description": "Gets all job instances assigned to endpoints contained by a specific static group [GET /v2.0/StaticGroups/{staticGroupId}/JobInstances]",
    "queryParams": [
      "JobDefinitionId",
      "LastAction",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_assignjobdefinitiontostaticgroup",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/StaticGroups/{staticGroupId}/AssignJobDefinition",
    "operationId": "AssignJobDefinitionToStaticGroup",
    "summary": "Assigns a job definition to endpoints contained by the specified static group",
    "description": "Assigns a job definition to endpoints contained by the specified static group [POST /v2.0/StaticGroups/{staticGroupId}/AssignJobDefinition]",
    "queryParams": [],
    "pathParams": [
      "staticGroupId"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_jobs_getjobinstancesbydynamicgroupid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/DynamicGroups/{dynamicGroupId}/JobInstances",
    "operationId": "GetJobInstancesByDynamicGroupId",
    "summary": "Gets all job instances assigned to endpoints contained by a specific dynamic group",
    "description": "Gets all job instances assigned to endpoints contained by a specific dynamic group [GET /v2.0/DynamicGroups/{dynamicGroupId}/JobInstances]",
    "queryParams": [
      "JobDefinitionId",
      "LastAction",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "dynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_assignjobdefinitiontowindowsdynamicgroup",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/DynamicGroups/{dynamicGroupId}/AssignJobDefinition",
    "operationId": "AssignJobDefinitionToWindowsDynamicGroup",
    "summary": "Assigns a job definition to endpoints contained by the specified dynamic group",
    "description": "Assigns a job definition to endpoints contained by the specified dynamic group [POST /v2.0/DynamicGroups/{dynamicGroupId}/AssignJobDefinition]",
    "queryParams": [],
    "pathParams": [
      "dynamicGroupId"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_jobs_getjobinstancesbyuniversaldynamicgroupid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/JobInstances",
    "operationId": "GetJobInstancesByUniversalDynamicGroupId",
    "summary": "Gets all job instances assigned to endpoints contained by a specific universal dynamic group",
    "description": "Gets all job instances assigned to endpoints contained by a specific universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/JobInstances]",
    "queryParams": [
      "JobDefinitionId",
      "LastAction",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_assignjobdefinitiontouniversaldynamicgroup",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/AssignJobDefinition",
    "operationId": "AssignJobDefinitionToUniversalDynamicGroup",
    "summary": "Assigns a job definition to endpoints contained by the specified universal dynamic group",
    "description": "Assigns a job definition to endpoints contained by the specified universal dynamic group [POST /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/AssignJobDefinition]",
    "queryParams": [],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_jobs_getkioskreleases",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/KioskReleases",
    "operationId": "GetKioskReleases",
    "summary": "Gets all kiosk releases",
    "description": "Gets all kiosk releases [GET /v2.0/KioskReleases]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_createkioskrelease",
    "module": "jobs",
    "method": "POST",
    "path": "/v2.0/KioskReleases",
    "operationId": "CreateKioskRelease",
    "summary": "Assigns a job definition to a target object. This can be an AD object, a logical group or an endpoint.The target is therefore able to login at baramundi Kiosk portal as a user or a device and choose the assigned job definition for execution on a specific endpoint.For kiosk release assignment JobAssignTarget rights on the job definition and SystemOrAdObjectAssignJob rights on the assignment target are required.",
    "description": "Assigns a job definition to a target object. This can be an AD object, a logical group or an endpoint.The target is therefore able to login at baramundi Kiosk portal as a user or a device and choose the assigned job definition for execution on a specific endpoint.For kiosk release assignment JobAssignTarget rights on the job definition and SystemOrAdObjectAssignJob rights on the assignment target are required. [POST /v2.0/KioskReleases]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_jobs_getkioskrelease",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/KioskReleases/{id}",
    "operationId": "GetKioskRelease",
    "summary": "Gets an assigned kiosk release by id",
    "description": "Gets an assigned kiosk release by id [GET /v2.0/KioskReleases/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_withdrawkioskrelease",
    "module": "jobs",
    "method": "DELETE",
    "path": "/v2.0/KioskReleases/{id}",
    "operationId": "WithdrawKioskRelease",
    "summary": "Withdraws a kiosk release",
    "description": "Withdraws a kiosk release [DELETE /v2.0/KioskReleases/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getkioskreleasesbyadobjectid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/ADObjects/{adObjectId}/KioskReleases",
    "operationId": "GetKioskReleasesByAdObjectId",
    "summary": "Gets all kiosk releases assigned to a specific ad user",
    "description": "Gets all kiosk releases assigned to a specific ad user [GET /v2.0/ADObjects/{adObjectId}/KioskReleases]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "adObjectId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getkioskreleasesbyjobdefinitionid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/JobDefinitions/{jobDefinitionId}/KioskReleases",
    "operationId": "GetKioskReleasesByJobDefinitionId",
    "summary": "Gets all kiosk releases assigned to a specific job definition",
    "description": "Gets all kiosk releases assigned to a specific job definition [GET /v2.0/JobDefinitions/{jobDefinitionId}/KioskReleases]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "jobDefinitionId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getkioskreleasesbyendpointid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/Endpoints/{endpointId}/KioskReleases",
    "operationId": "GetKioskReleasesByEndpointId",
    "summary": "Gets all kiosk releases assigned to a specific endpoint",
    "description": "Gets all kiosk releases assigned to a specific endpoint [GET /v2.0/Endpoints/{endpointId}/KioskReleases]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "endpointId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_jobs_getkioskreleasesbylogicalgroupid",
    "module": "jobs",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/KioskReleases",
    "operationId": "GetKioskReleasesByLogicalGroupId",
    "summary": "Gets all kiosk releases assigned to a specific logical group",
    "description": "Gets all kiosk releases assigned to a specific logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/KioskReleases]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_operatingsystems_getfolders",
    "module": "operatingsystems",
    "method": "GET",
    "path": "/v2.0/Folders",
    "operationId": "GetFolders",
    "summary": "Gets all folders",
    "description": "Gets all folders [GET /v2.0/Folders]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_operatingsystems_createfolder",
    "module": "operatingsystems",
    "method": "POST",
    "path": "/v2.0/Folders",
    "operationId": "CreateFolder",
    "summary": "Creates a folder according to the specified properties",
    "description": "Creates a folder according to the specified properties [POST /v2.0/Folders]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_operatingsystems_getfolder",
    "module": "operatingsystems",
    "method": "GET",
    "path": "/v2.0/Folders/{id}",
    "operationId": "GetFolder",
    "summary": "Gets a folder by id",
    "description": "Gets a folder by id [GET /v2.0/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_operatingsystems_updatefolder",
    "module": "operatingsystems",
    "method": "PATCH",
    "path": "/v2.0/Folders/{id}",
    "operationId": "UpdateFolder",
    "summary": "Updates a folder according to the specified properties",
    "description": "Updates a folder according to the specified properties [PATCH /v2.0/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_operatingsystems_deletefolder",
    "module": "operatingsystems",
    "method": "DELETE",
    "path": "/v2.0/Folders/{id}",
    "operationId": "DeleteFolder",
    "summary": "Deletes a folder by id",
    "description": "Deletes a folder by id [DELETE /v2.0/Folders/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_operatingsystems_getfoldersbyfolderid",
    "module": "operatingsystems",
    "method": "GET",
    "path": "/v2.0/Folders/{folderId}/Folders",
    "operationId": "GetFoldersByFolderId",
    "summary": "Gets all folders contained by a folder",
    "description": "Gets all folders contained by a folder [GET /v2.0/Folders/{folderId}/Folders]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize",
      "includeSubfolders"
    ],
    "pathParams": [
      "folderId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_operatingsystems_getwindowsendpoints",
    "module": "operatingsystems",
    "method": "GET",
    "path": "/v2.0/WindowsEndpoints",
    "operationId": "GetWindowsEndpoints",
    "summary": "Gets OS install information for all windows endpoints",
    "description": "Gets OS install information for all windows endpoints [GET /v2.0/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_operatingsystems_getwindowsendpoint",
    "module": "operatingsystems",
    "method": "GET",
    "path": "/v2.0/WindowsEndpoints/{id}",
    "operationId": "GetWindowsEndpoint",
    "summary": "Gets OS install information for a specific windows endpoint",
    "description": "Gets OS install information for a specific windows endpoint [GET /v2.0/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_operatingsystems_updatewindowsendpoint",
    "module": "operatingsystems",
    "method": "PATCH",
    "path": "/v2.0/WindowsEndpoints/{id}",
    "operationId": "UpdateWindowsEndpoint",
    "summary": "Sets the windows endpoint OS install configuration",
    "description": "Sets the windows endpoint OS install configuration [PATCH /v2.0/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_servermanagement_getapikeys",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/ApiKeys",
    "operationId": "GetApiKeys",
    "summary": "Get API keys",
    "description": "Get API keys [GET /v2.0/ApiKeys]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getcloudconnectors",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/CloudConnectors",
    "operationId": "GetCloudConnectors",
    "summary": "Get all cloud connectors",
    "description": "Get all cloud connectors [GET /v2.0/CloudConnectors]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getdipstatus",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/Dips",
    "operationId": "GetDipStatus",
    "summary": "Get DIP information",
    "description": "Get DIP information [GET /v2.0/Dips]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getdownloadjobs",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/DownloadJobs",
    "operationId": "GetDownloadJobs",
    "summary": "Gets all download jobs",
    "description": "Gets all download jobs [GET /v2.0/DownloadJobs]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "StateValue",
      "LastExecution",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getdownloadjob",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/DownloadJobs/{id}",
    "operationId": "GetDownloadJob",
    "summary": "Gets a download job by id",
    "description": "Gets a download job by id [GET /v2.0/DownloadJobs/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getgateway",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/Gateway",
    "operationId": "GetGateway",
    "summary": "Get gateway information",
    "description": "Get gateway information [GET /v2.0/Gateway]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getmanagementserver",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/ManagementServer",
    "operationId": "GetManagementServer",
    "summary": "Get information about the management server",
    "description": "Get information about the management server [GET /v2.0/ManagementServer]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_restartbaramundimanagementserver",
    "module": "servermanagement",
    "method": "POST",
    "path": "/v2.0/Restart",
    "operationId": "RestartBaramundiManagementServer",
    "summary": "Restart the management server. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D)",
    "description": "Restart the management server. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D) [POST /v2.0/Restart]",
    "queryParams": [
      "utcScheduleRestartTime"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_cancelscheduledrestartbaramundimanagementserver",
    "module": "servermanagement",
    "method": "POST",
    "path": "/v2.0/CancelScheduledRestart",
    "operationId": "CancelScheduledRestartBaramundiManagementServer",
    "summary": "Cancel the scheduled restart of the management server. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D)",
    "description": "Cancel the scheduled restart of the management server. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D) [POST /v2.0/CancelScheduledRestart]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getmicroservices",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/Microservices",
    "operationId": "GetMicroservices",
    "summary": "Get all microservices",
    "description": "Get all microservices [GET /v2.0/Microservices]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getmicroservice",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/Microservices/{id}",
    "operationId": "GetMicroservice",
    "summary": "Get a microservice",
    "description": "Get a microservice [GET /v2.0/Microservices/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_startmicroservice",
    "module": "servermanagement",
    "method": "POST",
    "path": "/v2.0/Microservices/{id}/Start",
    "operationId": "StartMicroservice",
    "summary": "Starts microservice. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D)",
    "description": "Starts microservice. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D) [POST /v2.0/Microservices/{id}/Start]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_stopmicroservice",
    "module": "servermanagement",
    "method": "POST",
    "path": "/v2.0/Microservices/{id}/Stop",
    "operationId": "StopMicroservice",
    "summary": "Stops a microservice. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D)",
    "description": "Stops a microservice. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D) [POST /v2.0/Microservices/{id}/Stop]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_restartmicroservice",
    "module": "servermanagement",
    "method": "POST",
    "path": "/v2.0/Microservices/{id}/Restart",
    "operationId": "RestartMicroservice",
    "summary": "Restart a microservice. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D)",
    "description": "Restart a microservice. Requires server setting rights (43F30D47-4410-438E-AAD0-98157456322D) [POST /v2.0/Microservices/{id}/Restart]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getaccessrights",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/Objects/{id}/Rights",
    "operationId": "GetAccessRights",
    "summary": "Gets the access rights for an object.",
    "description": "Gets the access rights for an object. [GET /v2.0/Objects/{id}/Rights]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_updateobjectpermission",
    "module": "servermanagement",
    "method": "PATCH",
    "path": "/v2.0/Objects/{id}",
    "operationId": "UpdateObjectPermission",
    "summary": "Updates the modifiable values of the specified object permission",
    "description": "Updates the modifiable values of the specified object permission [PATCH /v2.0/Objects/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_servermanagement_getpxerelays",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/PxeRelays",
    "operationId": "GetPxeRelays",
    "summary": "Get all PxE Relays",
    "description": "Get all PxE Relays [GET /v2.0/PxeRelays]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_getsecuritygroups",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/SecurityGroups",
    "operationId": "GetSecurityGroups",
    "summary": "Gets all security groups",
    "description": "Gets all security groups [GET /v2.0/SecurityGroups]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_createsecuritygroup",
    "module": "servermanagement",
    "method": "POST",
    "path": "/v2.0/SecurityGroups",
    "operationId": "CreateSecurityGroup",
    "summary": "Creates a security group according to the specified properties",
    "description": "Creates a security group according to the specified properties [POST /v2.0/SecurityGroups]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_servermanagement_getsecuritygroup",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/SecurityGroups/{id}",
    "operationId": "GetSecurityGroup",
    "summary": "Gets a security group by id",
    "description": "Gets a security group by id [GET /v2.0/SecurityGroups/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_deletesecuritygroup",
    "module": "servermanagement",
    "method": "DELETE",
    "path": "/v2.0/SecurityGroups/{id}",
    "operationId": "DeleteSecurityGroup",
    "summary": "Deletes a security group by id",
    "description": "Deletes a security group by id [DELETE /v2.0/SecurityGroups/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_updatesecuritygroup",
    "module": "servermanagement",
    "method": "PATCH",
    "path": "/v2.0/SecurityGroups/{id}",
    "operationId": "UpdateSecurityGroup",
    "summary": "Updates the modifiable values of the specified security group",
    "description": "Updates the modifiable values of the specified security group [PATCH /v2.0/SecurityGroups/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_servermanagement_getsecurityprofiles",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/SecurityProfiles",
    "operationId": "GetSecurityProfiles",
    "summary": "Gets all security profiles",
    "description": "Gets all security profiles [GET /v2.0/SecurityProfiles]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Name",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_createsecurityprofile",
    "module": "servermanagement",
    "method": "POST",
    "path": "/v2.0/SecurityProfiles",
    "operationId": "CreateSecurityProfile",
    "summary": "Creates a security profile according to the specified properties",
    "description": "Creates a security profile according to the specified properties [POST /v2.0/SecurityProfiles]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_servermanagement_getsecurityprofile",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/SecurityProfiles/{id}",
    "operationId": "GetSecurityProfile",
    "summary": "Gets a security profile by id",
    "description": "Gets a security profile by id [GET /v2.0/SecurityProfiles/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_deletesecurityprofile",
    "module": "servermanagement",
    "method": "DELETE",
    "path": "/v2.0/SecurityProfiles/{id}",
    "operationId": "DeleteSecurityProfile",
    "summary": "Deletes a security profile by id",
    "description": "Deletes a security profile by id [DELETE /v2.0/SecurityProfiles/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_servermanagement_updatesecurityprofile",
    "module": "servermanagement",
    "method": "PATCH",
    "path": "/v2.0/SecurityProfiles/{id}",
    "operationId": "UpdateSecurityProfile",
    "summary": "Updates the modifiable values of the specified security profile",
    "description": "Updates the modifiable values of the specified security profile [PATCH /v2.0/SecurityProfiles/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_servermanagement_getvpnappliance",
    "module": "servermanagement",
    "method": "GET",
    "path": "/v2.0/VpnAppliance",
    "operationId": "GetVpnAppliance",
    "summary": "Get VPN Appliance",
    "description": "Get VPN Appliance [GET /v2.0/VpnAppliance]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_software_getinstalledwindowssoftware",
    "module": "software",
    "method": "GET",
    "path": "/v2.0/InstalledWindowsSoftware",
    "operationId": "GetInstalledWindowsSoftware",
    "summary": "Gets all installed Windows software",
    "description": "Gets all installed Windows software [GET /v2.0/InstalledWindowsSoftware]",
    "queryParams": [
      "SearchQuery",
      "OrderBy",
      "Category",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_software_getinstalledwindowssoftwarebyendpointid",
    "module": "software",
    "method": "GET",
    "path": "/v2.0/WindowsEndpoints/{endpointId}/InstalledWindowsSoftware",
    "operationId": "GetInstalledWindowsSoftwareByEndpointId",
    "summary": "Gets all installed Windows software of a specific endpoint",
    "description": "Gets all installed Windows software of a specific endpoint [GET /v2.0/WindowsEndpoints/{endpointId}/InstalledWindowsSoftware]",
    "queryParams": [
      "SearchQuery",
      "OrderBy",
      "Category",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "endpointId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_software_getinstalledwindowssoftwarebylogicalgroupid",
    "module": "software",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/InstalledWindowsSoftware",
    "operationId": "GetInstalledWindowsSoftwareByLogicalGroupId",
    "summary": "Gets all installed Windows software of endpoints contained by a specific logical group",
    "description": "Gets all installed Windows software of endpoints contained by a specific logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/InstalledWindowsSoftware]",
    "queryParams": [
      "includeSubfolders",
      "SearchQuery",
      "OrderBy",
      "Category",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_software_getinstalledwindowssoftwarebyuniversaldynamicgroupid",
    "module": "software",
    "method": "GET",
    "path": "/v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/InstalledWindowsSoftware",
    "operationId": "GetInstalledWindowsSoftwareByUniversalDynamicGroupId",
    "summary": "Gets all installed Windows software of endpoints contained by a specific universal dynamic group",
    "description": "Gets all installed Windows software of endpoints contained by a specific universal dynamic group [GET /v2.0/UniversalDynamicGroups/{universalDynamicGroupId}/InstalledWindowsSoftware]",
    "queryParams": [
      "SearchQuery",
      "OrderBy",
      "Category",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "universalDynamicGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_updatemanagement_getwindowsendpoints",
    "module": "updatemanagement",
    "method": "GET",
    "path": "/v2.0/WindowsEndpoints",
    "operationId": "GetWindowsEndpoints",
    "summary": "Get information concerning Microsoft Update Management for all windows endpoints",
    "description": "Get information concerning Microsoft Update Management for all windows endpoints [GET /v2.0/WindowsEndpoints]",
    "queryParams": [
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_updatemanagement_getwindowsendpoint",
    "module": "updatemanagement",
    "method": "GET",
    "path": "/v2.0/WindowsEndpoints/{id}",
    "operationId": "GetWindowsEndpoint",
    "summary": "Get information concerning Microsoft Update Management for a specific windows endpoint",
    "description": "Get information concerning Microsoft Update Management for a specific windows endpoint [GET /v2.0/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_updatemanagement_updatewindowsendpoint",
    "module": "updatemanagement",
    "method": "PATCH",
    "path": "/v2.0/WindowsEndpoints/{id}",
    "operationId": "UpdateWindowsEndpoint",
    "summary": "Sets Microsoft Update Management update profile for windows endpoint. Can be resetted with null as given value.",
    "description": "Sets Microsoft Update Management update profile for windows endpoint. Can be resetted with null as given value. [PATCH /v2.0/WindowsEndpoints/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_variables_getvariabledefinitions",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/VariableDefinitions",
    "operationId": "GetVariableDefinitions",
    "summary": "Gets all variable definitions",
    "description": "Gets all variable definitions [GET /v2.0/VariableDefinitions]",
    "queryParams": [
      "Name",
      "Category",
      "Scope",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_createvariabledefinition",
    "module": "variables",
    "method": "POST",
    "path": "/v2.0/VariableDefinitions",
    "operationId": "CreateVariableDefinition",
    "summary": "Creates a new variable definition which leads to implicit creation of variable instances for all objects within the specified scopes",
    "description": "Creates a new variable definition which leads to implicit creation of variable instances for all objects within the specified scopes [POST /v2.0/VariableDefinitions]",
    "queryParams": [],
    "pathParams": [],
    "hasBody": true
  },
  {
    "toolName": "baramundi_variables_getvariabledefinitionbyid",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/VariableDefinitions/{id}",
    "operationId": "GetVariableDefinitionById",
    "summary": "Gets a variable definition with the specified id",
    "description": "Gets a variable definition with the specified id [GET /v2.0/VariableDefinitions/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_updatevariabledefinition",
    "module": "variables",
    "method": "PATCH",
    "path": "/v2.0/VariableDefinitions/{id}",
    "operationId": "UpdateVariableDefinition",
    "summary": "Updates the modifiable values of the specified variable definition",
    "description": "Updates the modifiable values of the specified variable definition [PATCH /v2.0/VariableDefinitions/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_variables_deletevariabledefinition",
    "module": "variables",
    "method": "DELETE",
    "path": "/v2.0/VariableDefinitions/{id}",
    "operationId": "DeleteVariableDefinition",
    "summary": "Deletes the variable definition with the specified id",
    "description": "Deletes the variable definition with the specified id [DELETE /v2.0/VariableDefinitions/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_getvariableinstances",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/VariableInstances",
    "operationId": "GetVariableInstances",
    "summary": "Gets all variable instances",
    "description": "Gets all variable instances [GET /v2.0/VariableInstances]",
    "queryParams": [
      "Name",
      "Category",
      "Scope",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_getvariableinstancebyid",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/VariableInstances/{id}",
    "operationId": "GetVariableInstanceById",
    "summary": "Gets the variable instance with the specified id",
    "description": "Gets the variable instance with the specified id [GET /v2.0/VariableInstances/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_updatevariableinstance",
    "module": "variables",
    "method": "PATCH",
    "path": "/v2.0/VariableInstances/{id}",
    "operationId": "UpdateVariableInstance",
    "summary": "Overrides the default value of the specified variable instance. Value can be reset to initial value by setting IsDefault property to true for all endpoint variable instances except windows endpoints.",
    "description": "Overrides the default value of the specified variable instance. Value can be reset to initial value by setting IsDefault property to true for all endpoint variable instances except windows endpoints. [PATCH /v2.0/VariableInstances/{id}]",
    "queryParams": [],
    "pathParams": [
      "id"
    ],
    "hasBody": true
  },
  {
    "toolName": "baramundi_variables_getvariableinstancesbyendpointid",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/Endpoints/{endpointId}/VariableInstances",
    "operationId": "GetVariableInstancesByEndpointId",
    "summary": "Gets all variable instances assigned to a specific endpoint",
    "description": "Gets all variable instances assigned to a specific endpoint [GET /v2.0/Endpoints/{endpointId}/VariableInstances]",
    "queryParams": [
      "Name",
      "Category",
      "Scope",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "endpointId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_getvariableinstancesbylogicalgroupid",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/LogicalGroups/{logicalGroupId}/VariableInstances",
    "operationId": "GetVariableInstancesByLogicalGroupId",
    "summary": "Gets all variable instances assigned to a specific logical group",
    "description": "Gets all variable instances assigned to a specific logical group [GET /v2.0/LogicalGroups/{logicalGroupId}/VariableInstances]",
    "queryParams": [
      "Name",
      "Category",
      "Scope",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "logicalGroupId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_getvariableinstancesbyadobjectid",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/ADObjects/{adObjectId}/VariableInstances",
    "operationId": "GetVariableInstancesByADObjectId",
    "summary": "Gets all variable instances assigned to a specific AD object",
    "description": "Gets all variable instances assigned to a specific AD object [GET /v2.0/ADObjects/{adObjectId}/VariableInstances]",
    "queryParams": [
      "Name",
      "Category",
      "Scope",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "adObjectId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_getvariableinstancesbywindowsjobdefinitonid",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/WindowsJobDefinitions/{windowsJobDefinitionId}/VariableInstances",
    "operationId": "GetVariableInstancesByWindowsJobDefinitonId",
    "summary": "Gets all variable instances assigned to a specific windows job definition",
    "description": "Gets all variable instances assigned to a specific windows job definition [GET /v2.0/WindowsJobDefinitions/{windowsJobDefinitionId}/VariableInstances]",
    "queryParams": [
      "Name",
      "Category",
      "Scope",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "windowsJobDefinitionId"
    ],
    "hasBody": false
  },
  {
    "toolName": "baramundi_variables_getvariableinstancesbywindowsapplicationid",
    "module": "variables",
    "method": "GET",
    "path": "/v2.0/WindowsApplications/{windowsApplicationId}/VariableInstances",
    "operationId": "GetVariableInstancesByWindowsApplicationId",
    "summary": "Gets all variable instances assigned to a specific windows application",
    "description": "Gets all variable instances assigned to a specific windows application [GET /v2.0/WindowsApplications/{windowsApplicationId}/VariableInstances]",
    "queryParams": [
      "Name",
      "Category",
      "Scope",
      "OrderBy",
      "SearchQuery",
      "Page",
      "PageSize"
    ],
    "pathParams": [
      "windowsApplicationId"
    ],
    "hasBody": false
  }
];

export const OPERATIONS: OperationDefinition[] = normalizeOperations(RAW_OPERATIONS);

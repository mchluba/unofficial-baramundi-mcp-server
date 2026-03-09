export interface ADUser {
  id: string;
  name?: string;
  principalName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  mail?: string | null;
  managerUserPrincipalName?: string | null;
}

export interface WindowsEndpointCpu {
  name?: string | null;
  type?: string | null;
  architecture?: string | null;
  frequency?: number | null;
  physicalCPUs?: number | null;
  logicalCores?: number | null;
  totalCores?: number | null;
}

export interface WindowsEndpointCustomState {
  type?: number | null;
  text?: string | null;
}

export interface WindowsEndpointClientAgentLink {
  extendedInternetMode?: boolean | null;
  networkMode?: string | null;
  lastNetworkMode?: string | null;
}

export interface WindowsEndpoint {
  id: string;
  type?: string | null;
  hostName?: string | null;
  displayName?: string | null;
  primaryMAC?: string | null;
  macList?: string | null;
  primaryIP?: string | null;
  primarySubnetMask?: string | null;
  comment?: string | null;
  activity?: string | null;
  lastSeen?: string | null;
  operatingSystem?: string | null;
  osVersionString?: string | null;
  logicalGroupId?: string | null;
  logicalGroup?: string | null;
  manufacturer?: string | null;
  modelName?: string | null;
  clientAgentVersion?: string | null;
  serialNumber?: string | null;
  registeredUser?: string | null;
  registeredUserId?: string | null;
  timeZone?: string | null;
  assignedScannerId?: string | null;
  assignedScannerName?: string | null;
  osVersionText?: string | null;
  domain?: string | null;
  logicalMAC?: string | null;
  ipNetworkId?: string | null;
  ipNetworkName?: string | null;
  ipList?: string | null;
  lastUser?: string | null;
  ieVersionString?: string | null;
  cpu?: WindowsEndpointCpu | null;
  totalRAM?: number | null;
  customState?: WindowsEndpointCustomState | null;
  lastChange?: string | null;
  bootMode?: string | null;
  lastBoot?: string | null;
  registeredUserUpdateMode?: string | null;
  userRelatedJobExecution?: string | null;
  isEnergyManagementActive?: boolean | null;
  energySchemeId?: string | null;
  energyScheme?: string | null;
  isDeactivated?: boolean | null;
  clientAgentLink?: WindowsEndpointClientAgentLink | null;
  clientAgentState?: string | null;
}

export interface VariableInstance {
  id: string;
  ownerId?: string | null;
  ownerName?: string | null;
  variableDefinitionId?: string | null;
  name?: string | null;
  scope?: string | null;
  category?: string | null;
  type?: string | null;
  value?: string | null;
  isDefault?: boolean | null;
}

export interface JobInstance {
  id: string;
  jobDefinitionId?: string | null;
  jobDefinitionName?: string | null;
  jobDefinitionDisplayName?: string | null;
  jobDefinitionType?: string | null;
  endpointId?: string | null;
  endpointName?: string | null;
  endpointType?: string | null;
  initiator?: string | null;
  start?: string | null;
  lastAction?: string | null;
  nextExecution?: string | null;
  successfulExecutions?: number | null;
  erroneousExecutions?: number | null;
  retries?: number | null;
  delays?: number | null;
  state?: string | null;
  stateDescription?: string | null;
}

export interface JobFolder {
  id: string;
  name?: string | null;
  comment?: string | null;
  parentId?: string | null;
  parent?: string | null;
}

export interface JobDefinition {
  id: string;
  name?: string | null;
  displayName?: string | null;
  type?: string | null;
  folderId?: string | null;
  folder?: string | null;
  category?: string | null;
  description?: string | null;
  comment?: string | null;
}

export interface JobInstanceForCreation {
  jobDefinitionId: string;
  endpointId: string;
  startIfAlreadyAssigned?: boolean;
}

export interface InstalledWindowsSoftware {
  vendor?: string | null;
  name?: string | null;
  version?: string | null;
  category?: string | null;
  source?: string | null;
  installed?: string | null;
  lastFound?: string | null;
  applicationId?: string | null;
  detectionRuleId?: string | null;
  endpointId?: string | null;
  endpointName?: string | null;
}

export interface WindowsUpdateManagementState {
  endpointId?: string | null;
  endpointName?: string | null;
  updateProfileId?: string | null;
  updateProfileName?: string | null;
  missingCriticalUpdates?: number | null;
  missingSecurityUpdates?: number | null;
  missingOtherUpdates?: number | null;
  updateDownloadMode?: string | null;
  lastInventory?: string | null;
  lastInventorySource?: string | null;
  lastSuccessfulUpdate?: string | null;
  lastSuccessfulUpdateSource?: string | null;
  deferredUpdates?: number | null;
  blockedUpdates?: number | null;
  featureUpdatesAvailable?: boolean | null;
  updateState?: string | null;
  targetReleaseVersion?: string | null;
}

export interface PagedResponse<T> {
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  data?: T[];
  items?: T[];
}

export interface ProblemDetails {
  title?: string;
  detail?: string;
  message?: string;
  [key: string]: unknown;
}

export type QueryParameters = Record<string, string | number | boolean | undefined>;

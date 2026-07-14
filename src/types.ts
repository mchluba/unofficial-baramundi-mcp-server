export type Primitive = string | number | boolean | null;

export interface OperationDefinition {
  toolName: string;
  originalToolName?: string;
  module: string;
  method: string;
  path: string;
  operationId: string;
  summary: string;
  description: string;
  queryParams: string[];
  pathParams: string[];
  hasBody: boolean;
}

export interface BaramundiConfig {
  serverUrl: string;
  httpHost: string;
  httpPort: number;
  httpPath: string;
  apiKey?: string;
  apiKeyHeader: string;
  allowWriteOperations: boolean;
  requestTimeoutMs: number;
  ignoreGatewayCa: boolean;
  gatewayCa?: Buffer;
  cert?: Buffer;
  key?: Buffer;
  pfx?: Buffer;
  passphrase?: string;
}

export interface CallArgs {
  path?: Record<string, Primitive>;
  query?: Record<string, Primitive>;
  body?: unknown;
}

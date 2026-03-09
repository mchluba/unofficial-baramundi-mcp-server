import * as http from "node:http";
import * as https from "node:https";

import { AppError, WriteOperationsDisabledError } from "../errors.js";
import type { Logger } from "../logger.js";
import type {
  ADUser,
  InstalledWindowsSoftware,
  JobDefinition,
  JobFolder,
  JobInstance,
  JobInstanceForCreation,
  PagedResponse,
  ProblemDetails,
  QueryParameters,
  VariableInstance,
  WindowsEndpoint,
  WindowsUpdateManagementState
} from "./types.js";

const DEFAULT_PAGE_SIZE = 1000;

export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

export interface BaramundiClientOptions {
  activeDirectoryBaseUrl: string;
  endpointsBaseUrl: string;
  variablesBaseUrl: string;
  jobsBaseUrl: string;
  softwareBaseUrl: string;
  updateManagementBaseUrl: string;
  clientCertPem: string;
  clientKeyPem: string;
  gatewayCaPem?: string;
  ignoreGatewayCa: boolean;
  allowWriteOperations: boolean;
  requestTimeoutMs: number;
}

export interface HttpRequestOptions {
  method: HttpMethod;
  url: URL;
  headers: Record<string, string>;
  body?: string;
  timeoutMs: number;
  tls?: {
    cert: string;
    key: string;
    ca?: string;
    rejectUnauthorized: boolean;
  };
}

export interface HttpResponse {
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}

export type HttpExecutor = (request: HttpRequestOptions) => Promise<HttpResponse>;

export class BaramundiClient {
  constructor(
    private readonly options: BaramundiClientOptions,
    private readonly logger: Logger,
    private readonly executor: HttpExecutor = nodeHttpExecutor
  ) {}

  async verifyStartupAccess(): Promise<void> {
    await Promise.all([
      this.requestJson<PagedResponse<ADUser>>(this.options.activeDirectoryBaseUrl, "GET", "/v2.0/ADUsers", {
        Page: 0,
        PageSize: 1
      }),
      this.requestJson<PagedResponse<WindowsEndpoint>>(
        this.options.endpointsBaseUrl,
        "GET",
        "/v2.0/WindowsEndpoints",
        {
          Page: 0,
          PageSize: 1
        }
      ),
      this.requestJson<PagedResponse<VariableInstance>>(
        this.options.variablesBaseUrl,
        "GET",
        "/v2.0/VariableInstances",
        {
          Page: 0,
          PageSize: 1
        }
      ),
      this.requestJson<PagedResponse<JobInstance>>(this.options.jobsBaseUrl, "GET", "/v2.0/JobInstances", {
        Page: 0,
        PageSize: 1
      }),
      this.requestJson<PagedResponse<InstalledWindowsSoftware>>(
        this.options.softwareBaseUrl,
        "GET",
        "/v2.0/InstalledWindowsSoftware",
        {
          Page: 0,
          PageSize: 1
        }
      ),
      this.requestJson<PagedResponse<WindowsUpdateManagementState>>(
        this.options.updateManagementBaseUrl,
        "GET",
        "/v2.0/WindowsEndpoints",
        {
          Page: 0,
          PageSize: 1
        }
      )
    ]);
  }

  async searchAdUsers(query: string): Promise<ADUser[]> {
    return this.listAllPages<ADUser>(this.options.activeDirectoryBaseUrl, "/v2.0/ADUsers", {
      SearchQuery: query
    });
  }

  async getWindowsEndpointsByAdUserId(adUserId: string): Promise<WindowsEndpoint[]> {
    return this.listAllPages<WindowsEndpoint>(
      this.options.endpointsBaseUrl,
      `/v2.0/ADUsers/${adUserId}/WindowsEndpoints`
    );
  }

  async getAllWindowsEndpoints(): Promise<WindowsEndpoint[]> {
    return this.listAllPages<WindowsEndpoint>(this.options.endpointsBaseUrl, "/v2.0/WindowsEndpoints");
  }

  async searchWindowsEndpoints(query: string): Promise<WindowsEndpoint[]> {
    return this.listAllPages<WindowsEndpoint>(this.options.endpointsBaseUrl, "/v2.0/WindowsEndpoints", {
      SearchQuery: query
    });
  }

  async getWindowsEndpointById(endpointId: string): Promise<WindowsEndpoint> {
    return this.requestJson<WindowsEndpoint>(
      this.options.endpointsBaseUrl,
      "GET",
      `/v2.0/WindowsEndpoints/${endpointId}`
    );
  }

  async getVariableInstancesByEndpointId(endpointId: string): Promise<VariableInstance[]> {
    return this.listAllPages<VariableInstance>(
      this.options.variablesBaseUrl,
      `/v2.0/Endpoints/${endpointId}/VariableInstances`
    );
  }

  async getVariableInstances(query: QueryParameters = {}): Promise<VariableInstance[]> {
    return this.listAllPages<VariableInstance>(
      this.options.variablesBaseUrl,
      "/v2.0/VariableInstances",
      query
    );
  }

  async getEndpointVariableInstancesByName(name: string): Promise<VariableInstance[]> {
    return this.getVariableInstances({
      Scope: "Endpoint",
      Name: name
    });
  }

  async getJobInstancesByEndpointId(endpointId: string): Promise<JobInstance[]> {
    return this.listAllPages<JobInstance>(
      this.options.jobsBaseUrl,
      `/v2.0/Endpoints/${endpointId}/JobInstances`
    );
  }

  async getAllJobFolders(): Promise<JobFolder[]> {
    return this.listAllPages<JobFolder>(this.options.jobsBaseUrl, "/v2.0/Folders");
  }

  async searchJobDefinitions(query: string): Promise<JobDefinition[]> {
    return this.listAllPages<JobDefinition>(this.options.jobsBaseUrl, "/v2.0/JobDefinitions", {
      SearchQuery: query
    });
  }

  async getJobDefinitionsByFolderId(
    folderId: string,
    query?: string,
    includeSubfolders = true
  ): Promise<JobDefinition[]> {
    return this.listAllPages<JobDefinition>(
      this.options.jobsBaseUrl,
      `/v2.0/Folders/${folderId}/JobDefinitions`,
      {
        SearchQuery: query?.trim() ? query : undefined,
        includeSubfolders
      }
    );
  }

  async getJobDefinitionById(jobDefinitionId: string): Promise<JobDefinition> {
    return this.requestJson<JobDefinition>(
      this.options.jobsBaseUrl,
      "GET",
      `/v2.0/JobDefinitions/${jobDefinitionId}`
    );
  }

  async getJobInstancesByJobDefinitionId(jobDefinitionId: string): Promise<JobInstance[]> {
    return this.listAllPages<JobInstance>(
      this.options.jobsBaseUrl,
      `/v2.0/JobDefinitions/${jobDefinitionId}/JobInstances`
    );
  }

  async getJobInstanceById(jobInstanceId: string): Promise<JobInstance> {
    return this.requestJson<JobInstance>(
      this.options.jobsBaseUrl,
      "GET",
      `/v2.0/JobInstances/${jobInstanceId}`
    );
  }

  async createJobInstance(jobInstance: JobInstanceForCreation): Promise<JobInstance> {
    return this.requestJson<JobInstance>(
      this.options.jobsBaseUrl,
      "POST",
      "/v2.0/JobInstances",
      undefined,
      jobInstance
    );
  }

  async startJobInstance(jobInstanceId: string): Promise<void> {
    await this.requestJson<void>(
      this.options.jobsBaseUrl,
      "POST",
      `/v2.0/JobInstances/${jobInstanceId}/Start`
    );
  }

  async stopJobInstance(jobInstanceId: string): Promise<void> {
    await this.requestJson<void>(
      this.options.jobsBaseUrl,
      "POST",
      `/v2.0/JobInstances/${jobInstanceId}/Stop`
    );
  }

  async resumeJobInstance(jobInstanceId: string): Promise<void> {
    await this.requestJson<void>(
      this.options.jobsBaseUrl,
      "POST",
      `/v2.0/JobInstances/${jobInstanceId}/Resume`
    );
  }

  async getInstalledWindowsSoftwareByEndpointId(endpointId: string): Promise<InstalledWindowsSoftware[]> {
    return this.listAllPages<InstalledWindowsSoftware>(
      this.options.softwareBaseUrl,
      `/v2.0/WindowsEndpoints/${endpointId}/InstalledWindowsSoftware`
    );
  }

  async getAllInstalledWindowsSoftware(query?: string): Promise<InstalledWindowsSoftware[]> {
    return this.listAllPages<InstalledWindowsSoftware>(
      this.options.softwareBaseUrl,
      "/v2.0/InstalledWindowsSoftware",
      {
        SearchQuery: query
      }
    );
  }

  async getAllWindowsUpdateManagementStates(): Promise<WindowsUpdateManagementState[]> {
    return this.listAllPages<WindowsUpdateManagementState>(
      this.options.updateManagementBaseUrl,
      "/v2.0/WindowsEndpoints"
    );
  }

  async getWindowsUpdateManagementByEndpointId(
    endpointId: string
  ): Promise<WindowsUpdateManagementState> {
    return this.requestJson<WindowsUpdateManagementState>(
      this.options.updateManagementBaseUrl,
      "GET",
      `/v2.0/WindowsEndpoints/${endpointId}`
    );
  }

  async get<T>(path: string, query?: QueryParameters): Promise<T> {
    return this.requestJson<T>(this.options.endpointsBaseUrl, "GET", path, query);
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    return this.requestJson<T>(this.options.endpointsBaseUrl, "POST", path, undefined, body);
  }

  async patch<T>(path: string, body: unknown): Promise<T> {
    return this.requestJson<T>(this.options.endpointsBaseUrl, "PATCH", path, undefined, body);
  }

  async deleteRequest<T>(path: string): Promise<T> {
    return this.requestJson<T>(this.options.endpointsBaseUrl, "DELETE", path);
  }

  private async listAllPages<T>(
    baseUrl: string,
    path: string,
    query: QueryParameters = {}
  ): Promise<T[]> {
    const items: T[] = [];
    let page = 0;

    while (true) {
      const response = await this.requestJson<PagedResponse<T>>(baseUrl, "GET", path, {
        ...query,
        Page: page,
        PageSize: DEFAULT_PAGE_SIZE
      });

      items.push(...getPageData(response, path));

      const lastPageIndex = Math.max(response.totalPages - 1, 0);
      if (!response.hasNextPage || response.currentPage >= lastPageIndex) {
        break;
      }

      page = response.currentPage + 1;
    }

    return items;
  }

  private async requestJson<T>(
    baseUrl: string,
    method: HttpMethod,
    path: string,
    query?: QueryParameters,
    body?: unknown
  ): Promise<T> {
    if (method !== "GET" && !this.options.allowWriteOperations) {
      throw new WriteOperationsDisabledError();
    }

    const requestUrl = buildRequestUrl(baseUrl, path, query);
    const requestBody = body === undefined ? undefined : JSON.stringify(body);
    const startedAt = Date.now();

    const response = await this.executor({
      method,
      url: requestUrl,
      headers: buildHeaders(requestBody),
      body: requestBody,
      timeoutMs: this.options.requestTimeoutMs,
      tls:
        requestUrl.protocol === "https:"
          ? {
              cert: this.options.clientCertPem,
              key: this.options.clientKeyPem,
              ca: this.options.gatewayCaPem,
              rejectUnauthorized: !this.options.ignoreGatewayCa
            }
          : undefined
    });

    this.logger.info("baramundi.request", {
      method,
      path: requestUrl.pathname,
      statusCode: response.statusCode,
      durationMs: Date.now() - startedAt
    });

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw createHttpError(method, requestUrl.pathname, response);
    }

    if (response.body.trim() === "") {
      return undefined as T;
    }

    try {
      return JSON.parse(response.body) as T;
    } catch (error) {
      throw new AppError({
        code: "invalid_json_response",
        message: `baramundi returned invalid JSON for ${method} ${requestUrl.pathname}.`,
        statusCode: 502,
        cause: error
      });
    }
  }
}

export const nodeHttpExecutor: HttpExecutor = async (
  request: HttpRequestOptions
): Promise<HttpResponse> =>
  new Promise<HttpResponse>((resolve, reject) => {
    const requestOptions: https.RequestOptions = {
      method: request.method,
      headers: request.headers,
      timeout: request.timeoutMs
    };

    if (request.url.protocol === "https:") {
      requestOptions.cert = request.tls?.cert;
      requestOptions.key = request.tls?.key;
      requestOptions.ca = request.tls?.ca;
      requestOptions.rejectUnauthorized = request.tls?.rejectUnauthorized;
    }

    const client = request.url.protocol === "https:" ? https : http;
    const outgoingRequest = client.request(request.url, requestOptions, (incomingResponse) => {
      const chunks: Buffer[] = [];

      incomingResponse.on("data", (chunk) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });

      incomingResponse.on("end", () => {
        resolve({
          statusCode: incomingResponse.statusCode ?? 0,
          headers: incomingResponse.headers,
          body: Buffer.concat(chunks).toString("utf8")
        });
      });
    });

    outgoingRequest.setTimeout(request.timeoutMs, () => {
      outgoingRequest.destroy(new Error(`Request timed out after ${request.timeoutMs}ms.`));
    });

    outgoingRequest.on("error", reject);

    if (request.body !== undefined) {
      outgoingRequest.write(request.body);
    }

    outgoingRequest.end();
  });

function buildHeaders(body: string | undefined): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json"
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = String(Buffer.byteLength(body));
  }

  return headers;
}

function buildRequestUrl(baseUrl: string, path: string, query?: QueryParameters): URL {
  const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  const url = new URL(normalizedPath, normalizedBaseUrl);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url;
}

function createHttpError(method: HttpMethod, path: string, response: HttpResponse): AppError {
  const parsedProblem = tryParseProblemDetails(response.body);
  const detail = parsedProblem?.detail ?? parsedProblem?.message ?? parsedProblem?.title;
  const message = detail
    ? `baramundi ${method} ${path} failed with status ${response.statusCode}: ${detail}`
    : `baramundi ${method} ${path} failed with status ${response.statusCode}.`;

  return new AppError({
    code: "baramundi_http_error",
    message,
    statusCode: response.statusCode >= 400 && response.statusCode < 600 ? response.statusCode : 502
  });
}

function tryParseProblemDetails(body: string): ProblemDetails | undefined {
  if (body.trim() === "") {
    return undefined;
  }

  try {
    return JSON.parse(body) as ProblemDetails;
  } catch {
    return undefined;
  }
}

function getPageData<T>(response: PagedResponse<T>, path: string): T[] {
  const pageData = response.data ?? response.items;
  if (Array.isArray(pageData)) {
    return pageData;
  }

  throw new AppError({
    code: "invalid_json_response",
    message: `baramundi returned an unexpected paged response for GET ${path}.`,
    statusCode: 502
  });
}

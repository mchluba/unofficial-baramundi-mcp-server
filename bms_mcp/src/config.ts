import { z } from "zod";

import { AppError } from "./errors.js";

const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;
const DEFAULT_HEALTH_PATH = "/health";

const envSchema = z.object({
  BARAMUNDI_SERVER_URL: z.string().min(1),
  BARAMUNDI_CLIENT_CERT_BASE64: z.string().min(1),
  BARAMUNDI_CLIENT_KEY_BASE64: z.string().min(1),
  BARAMUNDI_IGNORE_GATEWAY_CA: z.string().optional(),
  BARAMUNDI_GATEWAY_CA_BASE64: z.string().optional(),
  ALLOW_WRITE_OPERATIONS: z.string().optional(),
  MCP_HTTP_HOST: z.string().default("127.0.0.1"),
  MCP_HTTP_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MCP_HTTP_PATH: z.string().default("/mcp")
});

export interface AppConfig {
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
  mcpHost: string;
  mcpPort: number;
  mcpPath: string;
  healthPath: string;
}

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new AppError({
      code: "invalid_environment",
      message: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "),
      statusCode: 500,
      expose: true
    });
  }

  const values = parsed.data;

  return {
    activeDirectoryBaseUrl: normalizeServiceBaseUrl(values.BARAMUNDI_SERVER_URL, "activedirectory"),
    endpointsBaseUrl: normalizeServiceBaseUrl(values.BARAMUNDI_SERVER_URL, "endpoints"),
    variablesBaseUrl: normalizeServiceBaseUrl(values.BARAMUNDI_SERVER_URL, "variables"),
    jobsBaseUrl: normalizeServiceBaseUrl(values.BARAMUNDI_SERVER_URL, "jobs"),
    softwareBaseUrl: normalizeServiceBaseUrl(values.BARAMUNDI_SERVER_URL, "software"),
    updateManagementBaseUrl: normalizeServiceBaseUrl(values.BARAMUNDI_SERVER_URL, "updatemanagement"),
    clientCertPem: decodeBase64Value("BARAMUNDI_CLIENT_CERT_BASE64", values.BARAMUNDI_CLIENT_CERT_BASE64),
    clientKeyPem: decodeBase64Value("BARAMUNDI_CLIENT_KEY_BASE64", values.BARAMUNDI_CLIENT_KEY_BASE64),
    gatewayCaPem: values.BARAMUNDI_GATEWAY_CA_BASE64
      ? decodeBase64Value("BARAMUNDI_GATEWAY_CA_BASE64", values.BARAMUNDI_GATEWAY_CA_BASE64)
      : undefined,
    ignoreGatewayCa: parseBoolean(values.BARAMUNDI_IGNORE_GATEWAY_CA, true),
    allowWriteOperations: parseBoolean(values.ALLOW_WRITE_OPERATIONS, false),
    requestTimeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
    mcpHost: values.MCP_HTTP_HOST,
    mcpPort: values.MCP_HTTP_PORT,
    mcpPath: normalizeHttpPath(values.MCP_HTTP_PATH),
    healthPath: DEFAULT_HEALTH_PATH
  };
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "true") {
    return true;
  }

  if (normalized === "false") {
    return false;
  }

  throw new AppError({
    code: "invalid_environment",
    message: `Expected a boolean value but received "${value}".`,
    statusCode: 500,
    expose: true
  });
}

function decodeBase64Value(name: string, value: string): string {
  try {
    const decoded = Buffer.from(value, "base64").toString("utf8").trim();
    if (!decoded) {
      throw new Error("Decoded value is empty.");
    }

    return decoded;
  } catch (error) {
    throw new AppError({
      code: "invalid_environment",
      message: `${name} is not a valid Base64 encoded UTF-8 string.`,
      statusCode: 500,
      expose: true,
      cause: error
    });
  }
}

function normalizeHttpPath(value: string): string {
  const trimmed = value.trim();
  if (trimmed === "") {
    return "/mcp";
  }

  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function normalizeServiceBaseUrl(rawUrl: string, serviceName: string): string {
  const url = new URL(rawUrl);
  const pathname = url.pathname.replace(/\/+$/, "");
  const normalizedPathname = pathname === "/" ? "" : pathname;
  const lowerPathname = normalizedPathname.toLowerCase();
  const bconnectIndex = lowerPathname.lastIndexOf("/bconnect");

  if (normalizedPathname === "") {
    url.pathname = `/bconnect/${serviceName}`;
  } else if (bconnectIndex >= 0) {
    const prefix = normalizedPathname.slice(0, bconnectIndex);
    url.pathname = `${prefix}/bconnect/${serviceName}`;
  } else {
    url.pathname = `${normalizedPathname}/bconnect/${serviceName}`;
  }

  return url.toString().replace(/\/$/, "");
}

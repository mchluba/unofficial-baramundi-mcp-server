import https from "node:https";
import { URL } from "node:url";
import { BaramundiConfig, CallArgs, OperationDefinition } from "./types.js";

type LogFn = (event: string, fields: Record<string, unknown>) => void;

function buildPath(template: string, params: Record<string, unknown>): string {
  return template.replace(/\{([^}]+)\}/g, (_, key: string) => {
    const value = params[key];
    if (value === undefined || value === null) {
      throw new Error(`Missing path parameter: ${key}`);
    }

    return encodeURIComponent(String(value));
  });
}

function toQueryString(query: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }

    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }

  return parts.length ? `?${parts.join("&")}` : "";
}

export class BaramundiClient {
  private readonly agent: https.Agent;

  public constructor(private readonly config: BaramundiConfig, private readonly log: LogFn = () => undefined) {
    this.agent = new https.Agent({
      cert: config.cert,
      key: config.key,
      ca: config.gatewayCa,
      pfx: config.pfx,
      passphrase: config.passphrase,
      rejectUnauthorized: !config.ignoreGatewayCa,
      keepAlive: true
    });
  }

  public async execute(operation: OperationDefinition, args: CallArgs): Promise<unknown> {
    const startedAt = Date.now();
    const path = buildPath(operation.path, args.path ?? {});
    const query = toQueryString(args.query ?? {});
    const endpoint = `${this.config.serverUrl}/${operation.module}${path}${query}`;

    const headers: Record<string, string> = {
      Accept: "application/json"
    };

    if (this.config.apiKey) {
      headers[this.config.apiKeyHeader] = this.config.apiKey;
    }

    let bodyPayload: string | undefined;
    if (operation.hasBody && args.body !== undefined) {
      headers["Content-Type"] = "application/json";
      bodyPayload = JSON.stringify(args.body);
    }

    const url = new URL(endpoint);
    this.log("http.request.start", {
      method: operation.method,
      path: `${url.pathname}${url.search}`,
      host: url.host
    });

    return await new Promise((resolve, reject) => {
      const request = https.request(
        {
          protocol: url.protocol,
          hostname: url.hostname,
          port: url.port || 443,
          method: operation.method,
          path: `${url.pathname}${url.search}`,
          headers,
          agent: this.agent,
          timeout: this.config.requestTimeoutMs
        },
        (response) => {
          const chunks: Buffer[] = [];
          response.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
          response.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf-8");
            const contentType = String(response.headers["content-type"] ?? "");
            const isJson = contentType.toLowerCase().includes("application/json");
            const payload = isJson && text ? JSON.parse(text) : text;

            this.log("http.request.end", {
              method: operation.method,
              path: `${url.pathname}${url.search}`,
              statusCode: response.statusCode ?? 0,
              durationMs: Date.now() - startedAt
            });

            if ((response.statusCode ?? 500) >= 400) {
              reject(
                new Error(
                  `HTTP ${response.statusCode ?? 500}: ${
                    typeof payload === "string" ? payload : JSON.stringify(payload)
                  }`
                )
              );
              return;
            }

            resolve(payload);
          });
        }
      );

      request.on("timeout", () => {
        this.log("http.request.timeout", {
          method: operation.method,
          path: `${url.pathname}${url.search}`,
          timeoutMs: this.config.requestTimeoutMs,
          durationMs: Date.now() - startedAt
        });
        request.destroy(new Error("Request timeout reached."));
      });

      request.on("error", (error) => {
        this.log("http.request.error", {
          method: operation.method,
          path: `${url.pathname}${url.search}`,
          durationMs: Date.now() - startedAt,
          error: String(error)
        });
        reject(error);
      });

      if (bodyPayload) {
        request.write(bodyPayload);
      }

      request.end();
    });
  }
}

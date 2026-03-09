export interface Logger {
  debug(message: string, metadata?: Record<string, unknown>): void;
  info(message: string, metadata?: Record<string, unknown>): void;
  warn(message: string, metadata?: Record<string, unknown>): void;
  error(message: string, metadata?: Record<string, unknown>): void;
}

type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

const REDACTED = "[redacted]";
const SENSITIVE_KEY_PATTERN = /(authorization|cert|cookie|key|password|secret|token)/i;
const ACTIVE_LEVEL = LOG_LEVELS.info;

export function createLogger(name: string): Logger {
  return {
    debug: (message, metadata) => log(name, "debug", message, metadata),
    info: (message, metadata) => log(name, "info", message, metadata),
    warn: (message, metadata) => log(name, "warn", message, metadata),
    error: (message, metadata) => log(name, "error", message, metadata)
  };
}

function log(
  name: string,
  level: LogLevel,
  message: string,
  metadata?: Record<string, unknown>
): void {
  if (LOG_LEVELS[level] < ACTIVE_LEVEL) {
    return;
  }

  const entry: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    logger: name,
    level,
    message
  };

  if (metadata && Object.keys(metadata).length > 0) {
    entry.metadata = sanitizeValue(metadata);
  }

  const line = JSON.stringify(entry, jsonReplacer);
  const output = level === "error" ? process.stderr : process.stdout;
  output.write(`${line}\n`);
}

function jsonReplacer(_key: string, value: unknown): unknown {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack
    };
  }

  return value;
}

function sanitizeValue(value: unknown, key = ""): unknown {
  if (SENSITIVE_KEY_PATTERN.test(key)) {
    return REDACTED;
  }

  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value !== "object") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  const result: Record<string, unknown> = {};
  for (const [childKey, childValue] of Object.entries(value)) {
    result[childKey] = sanitizeValue(childValue, childKey);
  }

  return result;
}

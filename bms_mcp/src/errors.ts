export class AppError extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly expose: boolean;

  constructor(params: {
    code: string;
    message: string;
    statusCode?: number;
    expose?: boolean;
    cause?: unknown;
  }) {
    super(params.message, params.cause !== undefined ? { cause: params.cause } : undefined);
    this.name = "AppError";
    this.code = params.code;
    this.statusCode = params.statusCode ?? 500;
    this.expose = params.expose ?? true;
  }
}

export class WriteOperationsDisabledError extends AppError {
  constructor() {
    super({
      code: "write_operations_disabled",
      message: "Write operations are disabled. Set ALLOW_WRITE_OPERATIONS=true to enable POST, PATCH, and DELETE requests.",
      statusCode: 403
    });
    this.name = "WriteOperationsDisabledError";
  }
}

export function ensureError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(String(error));
}

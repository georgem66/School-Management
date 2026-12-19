export type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION: 422,
  INTERNAL: 500,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS[code];
  }
}

export const Errors = {
  unauthorized: (message = "You need to sign in to continue.") =>
    new AppError("UNAUTHORIZED", message),
  forbidden: (message = "You do not have permission to do that.") =>
    new AppError("FORBIDDEN", message),
  notFound: (message = "We could not find what you were looking for.") =>
    new AppError("NOT_FOUND", message),
  conflict: (message: string) => new AppError("CONFLICT", message),
  validation: (message: string) => new AppError("VALIDATION", message),
  internal: (message = "Something went wrong on our side.") =>
    new AppError("INTERNAL", message),
};

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

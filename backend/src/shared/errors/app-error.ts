export type AppErrorCode =
  | "ACCESS_DENIED"
  | "AGENCY_PROFILE_ALREADY_EXISTS"
  | "AGENCY_PROFILE_NOT_FOUND"
  | "AUTHENTICATION_REQUIRED"
  | "DRIVER_LICENSE_ALREADY_EXISTS"
  | "DRIVER_NOT_FOUND"
  | "EMAIL_ALREADY_REGISTERED"
  | "INVALID_CREDENTIALS"
  | "INVALID_SESSION"
  | "LOAD_CONFLICT"
  | "LOAD_NOT_FOUND"
  | "LOCATION_NOT_FOUND"
  | "MAPS_UNAVAILABLE"
  | "TRUCK_NOT_FOUND"
  | "TRUCK_NOT_ACTIVE"
  | "TRUCK_AVAILABILITY_CONFLICT"
  | "TRUCK_AVAILABILITY_NOT_FOUND"
  | "TRUCK_REGISTRATION_ALREADY_EXISTS"
  | "DRIVER_NOT_ACTIVE"
  | "VALIDATION_ERROR";

type AppErrorOptions = {
  code: AppErrorCode;
  details?: Record<string, string[]> | undefined;
  message: string;
  statusCode: number;
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly details: Record<string, string[]> | undefined;
  readonly statusCode: number;

  constructor({ code, details, message, statusCode }: AppErrorOptions) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.details = details;
    this.statusCode = statusCode;
  }
}

export const isAppError = (error: unknown): error is AppError =>
  error instanceof AppError;

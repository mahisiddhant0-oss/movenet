export type AppErrorCode =
  | "ACCESS_DENIED"
  | "AGENCY_PROFILE_ALREADY_EXISTS"
  | "AGENCY_PROFILE_NOT_FOUND"
  | "AUTHENTICATION_REQUIRED"
  | "BID_NOT_AVAILABLE"
  | "DRIVER_LICENSE_ALREADY_EXISTS"
  | "DRIVER_NOT_FOUND"
  | "EMAIL_ALREADY_REGISTERED"
  | "EMAIL_DELIVERY_FAILED"
  | "EMAIL_PROVIDER_NOT_CONFIGURED"
  | "EMAIL_PROVIDER_UNAVAILABLE"
  | "EMAIL_VERIFICATION_ATTEMPTS_EXCEEDED"
  | "EMAIL_VERIFICATION_COOLDOWN"
  | "EMAIL_VERIFICATION_EXPIRED"
  | "EMAIL_VERIFICATION_INVALID"
  | "INVALID_CREDENTIALS"
  | "INVALID_SESSION"
  | "LOAD_CONFLICT"
  | "LOAD_NOT_FOUND"
  | "MATCHING_NOT_READY"
  | "MATCH_NOT_FOUND"
  | "NOTIFICATION_NOT_FOUND"
  | "OAUTH_CALLBACK_INVALID"
  | "OAUTH_EMAIL_UNAVAILABLE"
  | "OAUTH_EMAIL_NOT_VERIFIED"
  | "OAUTH_ID_TOKEN_INVALID"
  | "OAUTH_NOT_CONFIGURED"
  | "OAUTH_PROVIDER_UNAVAILABLE"
  | "OAUTH_STATE_INVALID"
  | "OAUTH_TOKEN_EXCHANGE_FAILED"
  | "OFFER_CONFLICT"
  | "OFFER_NOT_FOUND"
  | "BOOKING_CONFLICT"
  | "BOOKING_NOT_FOUND"
  | "IDEMPOTENCY_KEY_CONFLICT"
  | "RATE_LIMITED"
  | "LOCATION_NOT_FOUND"
  | "MAPS_UNAVAILABLE"
  | "MALFORMED_JSON"
  | "PAYLOAD_TOO_LARGE"
  | "TRUCK_NOT_FOUND"
  | "TRUCK_NOT_ACTIVE"
  | "TRUCK_AVAILABILITY_CONFLICT"
  | "TRUCK_AVAILABILITY_NOT_FOUND"
  | "TRUCK_REGISTRATION_ALREADY_EXISTS"
  | "DRIVER_NOT_ACTIVE"
  | "VALIDATION_ERROR"
  | "AI_UNAVAILABLE";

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

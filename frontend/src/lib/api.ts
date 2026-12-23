type ApiSuccess<T> = {
  data: T;
  success: true;
};

type ApiFailure = {
  error: {
    code?: string;
    details?: Record<string, string[]>;
    message?: string;
  };
  success: false;
};

export const apiBaseUrl = (() => {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL;

  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, "");
  }

  if (import.meta.env.DEV) {
    return "http://localhost:4000/api/v1";
  }

  throw new Error("VITE_API_BASE_URL must be configured for production.");
})();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isApiSuccess = <T>(value: unknown): value is ApiSuccess<T> =>
  isRecord(value) && value.success === true && "data" in value;

const isApiFailure = (value: unknown): value is ApiFailure =>
  isRecord(value) && value.success === false && isRecord(value.error);

const toValidationDetails = (
  value: unknown
): Record<string, string[]> | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }

  const details = Object.entries(value).filter(
    (entry): entry is [string, string[]] =>
      Array.isArray(entry[1]) && entry[1].every((message) => typeof message === "string")
  );

  return details.length > 0 ? Object.fromEntries(details) : undefined;
};

export class ApiError extends Error {
  readonly code: string;
  readonly details?: Record<string, string[]>;

  constructor(
    message: string,
    code = "REQUEST_FAILED",
    details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;

    if (details) {
      this.details = details;
    }
  }
}

export const getApiErrorMessage = (
  error: unknown,
  fallbackMessage: string
): string => (error instanceof ApiError ? error.message : fallbackMessage);

export const apiRequest = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      credentials: "include",
      ...options
    });
  } catch {
    throw new ApiError(
      "We could not reach MoveNet. Check your connection and try again.",
      "NETWORK_ERROR"
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;

  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      "MoveNet returned an unexpected response. Please try again.",
      "INVALID_RESPONSE"
    );
  }

  if (!response.ok || !isApiSuccess<T>(payload)) {
    if (isApiFailure(payload)) {
      throw new ApiError(
        typeof payload.error.message === "string"
          ? payload.error.message
          : "Your request could not be completed.",
        typeof payload.error.code === "string"
          ? payload.error.code
          : "REQUEST_FAILED",
        toValidationDetails(payload.error.details)
      );
    }

    throw new ApiError(
      "Your request could not be completed. Please try again.",
      "REQUEST_FAILED"
    );
  }

  return payload.data;
};

export const authenticatedApiRequest = <T>(
  accessToken: string,
  path: string,
  options: RequestInit = {}
): Promise<T> =>
  apiRequest<T>(path, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`
    }
  });

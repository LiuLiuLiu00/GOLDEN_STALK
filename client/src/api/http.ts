export class ApiRequestError extends Error {
  response: {
    status: number;
    data: { error: { code: string; message: string } };
  };

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.response = {
      status,
      data: {
        error: {
          code: status === 403 ? 'FORBIDDEN' : 'REQUEST_FAILED',
          message,
        },
      },
    };
  }
}

interface StatusResponse<T> {
  status: number;
  data: T;
}

export function ensureAllowed<T>(
  response: StatusResponse<T>,
  forbiddenMessage = 'You do not have permission to perform this action.',
): T {
  if (response.status === 403) {
    throw new ApiRequestError(forbiddenMessage, 403);
  }
  return response.data;
}

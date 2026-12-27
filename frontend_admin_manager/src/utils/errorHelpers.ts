interface ApiErrorPayload {
  message?: string;
  data?: Record<string, string> | unknown;
}

interface AxiosLikeError {
  message?: string;
  response?: {
    data?: ApiErrorPayload;
  };
}

export const extractErrorMessage = (error: unknown, fallback = 'Đã xảy ra lỗi không xác định'): string => {
  if (error && typeof error === 'object') {
    const candidate = error as AxiosLikeError;
    const serverMessage = candidate.response?.data?.message;
    if (typeof serverMessage === 'string' && serverMessage.trim().length > 0) {
      return serverMessage;
    }
    if (typeof candidate.message === 'string' && candidate.message.trim().length > 0) {
      return candidate.message;
    }
  }
  return fallback;
};

export const extractValidationErrors = (error: unknown): Record<string, string> | null => {
  if (!error || typeof error !== 'object') return null;
  const candidate = error as AxiosLikeError;
  const rawData = candidate.response?.data?.data;
  if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
    return null;
  }

  const entries = Object.entries(rawData as Record<string, unknown>).filter(
    ([, value]) => typeof value === 'string'
  ) as Array<[string, string]>;

  return entries.length > 0 ? Object.fromEntries(entries) : null;
};

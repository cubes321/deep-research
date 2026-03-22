export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  onRetry?: (attempt: number, err: Error) => void;
}

const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504]);

function isRetryable(err: unknown): boolean {
  if (err instanceof TypeError && err.message.includes('fetch')) {
    return true; // Network error
  }
  if (err instanceof Error) {
    // Check for HTTP status codes in error messages
    const statusMatch = err.message.match(/:\s*(\d{3})/);
    if (statusMatch) {
      return RETRYABLE_STATUS_CODES.has(Number(statusMatch[1]));
    }
    // Retry on timeout, connection reset, DNS failures
    if (
      err.name === 'AbortError' ||
      err.message.includes('ECONNRESET') ||
      err.message.includes('ECONNREFUSED') ||
      err.message.includes('ETIMEDOUT') ||
      err.message.includes('ENOTFOUND') ||
      err.message.includes('timeout')
    ) {
      return true;
    }
  }
  return true; // Default to retryable for unknown errors
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: RetryOptions = {},
): Promise<T> {
  const maxAttempts = opts.maxAttempts ?? 3;
  const baseDelayMs = opts.baseDelayMs ?? 1000;

  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      if (attempt === maxAttempts || !isRetryable(err)) {
        throw lastError;
      }

      opts.onRetry?.(attempt, lastError);

      // Exponential backoff with jitter: baseDelay * 2^(attempt-1) + random jitter
      const delay = baseDelayMs * Math.pow(2, attempt - 1) + Math.random() * 500;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}

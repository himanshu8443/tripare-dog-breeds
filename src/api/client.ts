export class ApiError extends Error {
  readonly status: number | null;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    options: { status?: number | null; isNetworkError?: boolean } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status ?? null;
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

export interface FetchJsonOptions {
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  sleepImpl?: (ms: number) => Promise<void>;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_BASE_DELAY_MS = 300;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

function computeBackoffMs(attempt: number, baseDelayMs: number): number {
  const exponential = baseDelayMs * Math.pow(2, attempt);
  const jitter = Math.random() * baseDelayMs * 0.5;
  return exponential + jitter;
}

export async function fetchJson<T = unknown>(
  url: string,
  options: FetchJsonOptions = {}
): Promise<T> {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxRetries = DEFAULT_MAX_RETRIES,
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    fetchImpl = fetch,
    signal,
    sleepImpl = defaultSleep,
  } = options;

  let lastError: Error = new ApiError('Request failed', { isNetworkError: true });

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (signal?.aborted) {
      throw new ApiError('Request aborted', { isNetworkError: false });
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!response.ok) {
        const err = new ApiError(`HTTP ${response.status} for ${url}`, {
          status: response.status,
          isNetworkError: false,
        });
        if (!isRetryableStatus(response.status) || attempt === maxRetries) {
          throw err;
        }
        lastError = err;
      } else {
        return (await response.json()) as T;
      }
    } catch (error) {
      if (error instanceof ApiError && error.status !== null && !isRetryableStatus(error.status)) {
        throw error;
      }
      if (signal?.aborted) {
        throw new ApiError('Request aborted', { isNetworkError: false });
      }
      lastError =
        error instanceof ApiError
          ? error
          : new ApiError(
              error instanceof Error ? error.message : 'Network request failed',
              { isNetworkError: true }
            );
      if (attempt === maxRetries) {
        throw lastError;
      }
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
    }

    const delayMs = computeBackoffMs(attempt, baseDelayMs);
    await sleepImpl(delayMs);
  }

  throw lastError;
}

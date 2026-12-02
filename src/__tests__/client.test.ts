import { ApiError, fetchJson } from '../api/client';

describe('fetchJson retry and backoff', () => {
  it('retries on 500 and succeeds on subsequent attempt', async () => {
    const sleepCalls: number[] = [];
    let attempt = 0;

    const mockFetch: typeof fetch = jest.fn(async () => {
      attempt++;
      if (attempt < 3) {
        return new Response('Server Error', { status: 500 });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const result = await fetchJson<{ ok: boolean }>('https://example.com/test', {
      fetchImpl: mockFetch,
      maxRetries: 3,
      baseDelayMs: 100,
      sleepImpl: async (ms) => {
        sleepCalls.push(ms);
      },
    });

    expect(result).toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(sleepCalls).toHaveLength(2);
    expect(sleepCalls[0]).toBeGreaterThanOrEqual(100);
    expect(sleepCalls[1]).toBeGreaterThanOrEqual(200);
  });

  it('retries on 429 rate limit', async () => {
    let attempt = 0;
    const mockFetch: typeof fetch = jest.fn(async () => {
      attempt++;
      if (attempt === 1) {
        return new Response('Too Many Requests', { status: 429 });
      }
      return new Response(JSON.stringify({ data: 42 }), { status: 200 });
    });

    const result = await fetchJson<{ data: number }>('https://example.com/rate', {
      fetchImpl: mockFetch,
      maxRetries: 2,
      baseDelayMs: 50,
      sleepImpl: async () => {},
    });

    expect(result).toEqual({ data: 42 });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('retries on network errors and throws ApiError after exhausting retries', async () => {
    const mockFetch: typeof fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });

    await expect(
      fetchJson('https://example.com/net-fail', {
        fetchImpl: mockFetch,
        maxRetries: 2,
        baseDelayMs: 10,
        sleepImpl: async () => {},
      })
    ).rejects.toMatchObject({
      name: 'ApiError',
      isNetworkError: true,
    });

    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('does not retry on non-429 4xx errors', async () => {
    const mockFetch: typeof fetch = jest.fn(async () => {
      return new Response('Not Found', { status: 404 });
    });

    await expect(
      fetchJson('https://example.com/missing', {
        fetchImpl: mockFetch,
        maxRetries: 3,
        baseDelayMs: 10,
        sleepImpl: async () => {},
      })
    ).rejects.toBeInstanceOf(ApiError);

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});

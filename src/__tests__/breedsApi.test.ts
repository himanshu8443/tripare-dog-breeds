import { fetchAllBreeds } from '../api/breeds';

function makeRawBreed(id: string, name: string) {
  return {
    id,
    type: 'breed',
    attributes: {
      name,
      description: `${name} description`,
      hypoallergenic: false,
    },
    relationships: {
      group: { data: { id: 'g-1', type: 'group' } },
    },
  };
}

function getRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

describe('fetchAllBreeds page merge and partial failure', () => {
  it('merges all pages and deduplicates by id', async () => {
    const mockFetch: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = getRequestUrl(input);
      if (url.includes('page[number]=1')) {
        return new Response(
          JSON.stringify({
            data: [makeRawBreed('b1', 'Akita'), makeRawBreed('b2', 'Beagle')],
            meta: { pagination: { current: 1, last: 3, records: 4 } },
          }),
          { status: 200 }
        );
      }
      if (url.includes('page[number]=2')) {
        return new Response(
          JSON.stringify({
            data: [makeRawBreed('b2', 'Beagle'), makeRawBreed('b3', 'Collie')],
            meta: { pagination: { current: 2, last: 3, records: 4 } },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          data: [makeRawBreed('b4', 'Dachshund')],
          meta: { pagination: { current: 3, last: 3, records: 4 } },
        }),
        { status: 200 }
      );
    });

    const result = await fetchAllBreeds({
      baseUrl: 'https://api.test',
      pageSize: 48,
      fetchImpl: mockFetch,
      maxRetries: 0,
    });

    expect(result.failedPages).toEqual([]);
    expect(result.totalRecords).toBe(4);
    expect(result.breeds.map((b) => b.id)).toEqual(['b1', 'b2', 'b3', 'b4']);
  });

  it('reports partial page failure without throwing', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const mockFetch: typeof fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = getRequestUrl(input);
      if (url.includes('page[number]=1')) {
        return new Response(
          JSON.stringify({
            data: [makeRawBreed('b1', 'Akita')],
            meta: { pagination: { current: 1, last: 3, records: 3 } },
          }),
          { status: 200 }
        );
      }
      if (url.includes('page[number]=2')) {
        return new Response('Internal Server Error', { status: 500 });
      }
      return new Response(
        JSON.stringify({
          data: [makeRawBreed('b3', 'Collie')],
          meta: { pagination: { current: 3, last: 3, records: 3 } },
        }),
        { status: 200 }
      );
    });

    const result = await fetchAllBreeds({
      baseUrl: 'https://api.test',
      pageSize: 48,
      fetchImpl: mockFetch,
      maxRetries: 0,
    });

    expect(result.failedPages).toEqual([2]);
    expect(result.breeds.map((b) => b.id)).toEqual(['b1', 'b3']);

    warnSpy.mockRestore();
  });
});

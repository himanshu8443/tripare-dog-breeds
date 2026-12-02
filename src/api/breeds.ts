import { env } from '../config/env';
import type { Breed, BreedGroup } from '../domain/types';
import { fetchJson, type FetchJsonOptions } from './client';
import { normalizeBreed, normalizeBreeds, normalizeGroups } from './normalize';
import {
  BreedListResponseSchema,
  GroupListResponseSchema,
  SingleBreedResponseSchema,
} from './schemas';

export interface FetchAllBreedsResult {
  breeds: Breed[];
  failedPages: number[];
  totalRecords: number | null;
}

export interface BreedsApiOptions extends FetchJsonOptions {
  baseUrl?: string;
  pageSize?: number;
  concurrency?: number;
}

interface PageResult {
  page: number;
  breeds: Breed[];
  lastPage: number;
  totalRecords: number | null;
}

async function fetchBreedsPage(
  page: number,
  baseUrl: string,
  pageSize: number,
  fetchOptions: FetchJsonOptions
): Promise<PageResult> {
  const url = `${baseUrl}/breeds?page[number]=${page}&page[size]=${pageSize}`;
  const raw = await fetchJson<unknown>(url, fetchOptions);
  const parsed = BreedListResponseSchema.parse(raw);
  const pagination = parsed.meta?.pagination;

  return {
    page,
    breeds: normalizeBreeds(parsed.data),
    lastPage: pagination?.last ?? page,
    totalRecords: pagination?.records ?? null,
  };
}

async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  limit: number
): Promise<T[]> {
  if (tasks.length === 0) return [];
  const results: T[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < tasks.length) {
      const current = nextIndex++;
      const task = tasks[current];
      if (task) {
        results[current] = await task();
      }
    }
  }

  const workerCount = Math.max(1, Math.min(limit, tasks.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

export async function fetchAllBreeds(
  options: BreedsApiOptions = {}
): Promise<FetchAllBreedsResult> {
  const {
    baseUrl = env.apiBaseUrl,
    pageSize = env.pageSize,
    concurrency = 3,
    ...fetchOptions
  } = options;

  const byId = new Map<string, Breed>();
  const failedPages: number[] = [];

  let firstPage: PageResult;
  try {
    firstPage = await fetchBreedsPage(1, baseUrl, pageSize, fetchOptions);
  } catch (error) {
    console.warn('[fetchAllBreeds] Failed to fetch page 1:', error);
    return {
      breeds: [],
      failedPages: [1],
      totalRecords: null,
    };
  }

  for (const breed of firstPage.breeds) {
    byId.set(breed.id, breed);
  }

  const lastPage = Math.max(1, firstPage.lastPage);
  if (lastPage > 1) {
    const remainingPages = Array.from(
      { length: lastPage - 1 },
      (_, idx) => idx + 2
    );

    const tasks = remainingPages.map((page) => async () => {
      try {
        const res = await fetchBreedsPage(page, baseUrl, pageSize, fetchOptions);
        return { ok: true as const, page, breeds: res.breeds };
      } catch (error) {
        console.warn(`[fetchAllBreeds] Failed to fetch page ${page}:`, error);
        return { ok: false as const, page };
      }
    });

    const results = await runWithConcurrency(tasks, concurrency);
    for (const result of results) {
      if (result.ok) {
        for (const breed of result.breeds) {
          byId.set(breed.id, breed);
        }
      } else {
        failedPages.push(result.page);
      }
    }
  }

  failedPages.sort((a, b) => a - b);

  return {
    breeds: Array.from(byId.values()),
    failedPages,
    totalRecords: firstPage.totalRecords,
  };
}

export async function fetchBreed(
  id: string,
  options: BreedsApiOptions = {}
): Promise<Breed | null> {
  const { baseUrl = env.apiBaseUrl, ...fetchOptions } = options;
  const url = `${baseUrl}/breeds/${encodeURIComponent(id)}`;
  const raw = await fetchJson<unknown>(url, fetchOptions);
  const parsed = SingleBreedResponseSchema.parse(raw);
  return normalizeBreed(parsed.data);
}

export async function fetchGroups(
  options: BreedsApiOptions = {}
): Promise<BreedGroup[]> {
  const { baseUrl = env.apiBaseUrl, ...fetchOptions } = options;
  const url = `${baseUrl}/groups`;
  const raw = await fetchJson<unknown>(url, fetchOptions);
  const parsed = GroupListResponseSchema.parse(raw);
  return normalizeGroups(parsed.data);
}

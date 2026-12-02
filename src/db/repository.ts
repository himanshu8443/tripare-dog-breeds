import type { Breed, BreedGroup } from '../domain/types';
import { getDb } from './schema';

interface BreedRow {
  id: string;
  data_json: string;
}

interface GroupRow {
  id: string;
  name: string;
}

interface MetaRow {
  value: string | null;
}

export interface ImageCacheRow {
  url: string;
  bytes: number;
  last_access: number;
}

export async function upsertBreeds(breeds: Breed[]): Promise<void> {
  if (breeds.length === 0) return;
  const db = await getDb();
  const now = Date.now();

  await db.withExclusiveTransactionAsync(async (txn) => {
    const stmt = await txn.prepareAsync(`
      INSERT OR REPLACE INTO breeds (
        id, name, name_lower, group_id, size_band, coat_length,
        hypoallergenic, good_with_children, good_with_dogs, good_with_strangers,
        thumb_url, search_text, data_json, updated_at
      ) VALUES (
        $id, $name, $name_lower, $group_id, $size_band, $coat_length,
        $hypoallergenic, $good_with_children, $good_with_dogs, $good_with_strangers,
        $thumb_url, $search_text, $data_json, $updated_at
      );
    `);

    try {
      for (const breed of breeds) {
        await stmt.executeAsync({
          $id: breed.id,
          $name: breed.name,
          $name_lower: breed.name.toLowerCase(),
          $group_id: breed.groupId,
          $size_band: breed.sizeBand,
          $coat_length: breed.coat.length,
          $hypoallergenic: breed.hypoallergenic ? 1 : 0,
          $good_with_children: breed.traits.goodWithChildren,
          $good_with_dogs: breed.traits.goodWithDogs,
          $good_with_strangers: breed.traits.goodWithStrangers,
          $thumb_url: breed.thumbUrl,
          $search_text: breed.searchText,
          $data_json: JSON.stringify(breed),
          $updated_at: now,
        });
      }
    } finally {
      await stmt.finalizeAsync();
    }
  });
}

export async function upsertGroups(groups: BreedGroup[]): Promise<void> {
  if (groups.length === 0) return;
  const db = await getDb();

  await db.withExclusiveTransactionAsync(async (txn) => {
    const stmt = await txn.prepareAsync(
      'INSERT OR REPLACE INTO groups (id, name) VALUES ($id, $name);'
    );
    try {
      for (const group of groups) {
        await stmt.executeAsync({
          $id: group.id,
          $name: group.name,
        });
      }
    } finally {
      await stmt.finalizeAsync();
    }
  });
}

export async function getAllBreeds(): Promise<Breed[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<BreedRow>(
    'SELECT id, data_json FROM breeds ORDER BY name_lower ASC;'
  );

  const breeds: Breed[] = [];
  for (const row of rows) {
    try {
      breeds.push(JSON.parse(row.data_json) as Breed);
    } catch (error) {
      console.warn(`[db] Failed to parse breed JSON for ${row.id}:`, error);
    }
  }
  return breeds;
}

export async function getBreed(id: string): Promise<Breed | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<BreedRow>(
    'SELECT id, data_json FROM breeds WHERE id = $id;',
    { $id: id }
  );
  if (!row) return null;

  try {
    return JSON.parse(row.data_json) as Breed;
  } catch (error) {
    console.warn(`[db] Failed to parse breed JSON for ${id}:`, error);
    return null;
  }
}

export async function getAllGroups(): Promise<BreedGroup[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<GroupRow>(
    'SELECT id, name FROM groups ORDER BY name ASC;'
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    breedIds: [],
  }));
}

export async function getMeta(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<MetaRow>(
    'SELECT value FROM sync_meta WHERE key = $key;',
    { $key: key }
  );
  return row?.value ?? null;
}

export async function setMeta(key: string, value: string | null): Promise<void> {
  const db = await getDb();
  if (value === null) {
    await db.runAsync('DELETE FROM sync_meta WHERE key = $key;', { $key: key });
    return;
  }
  await db.runAsync(
    'INSERT OR REPLACE INTO sync_meta (key, value) VALUES ($key, $value);',
    { $key: key, $value: value }
  );
}

export async function recordImageCacheAccess(
  url: string,
  bytes: number,
  lastAccess = Date.now()
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO image_cache (url, bytes, last_access) VALUES ($url, $bytes, $last_access);',
    { $url: url, $bytes: bytes, $last_access: lastAccess }
  );
}

export async function recordImageCacheAccessBatch(
  entries: ImageCacheRow[]
): Promise<void> {
  if (entries.length === 0) return;
  const db = await getDb();

  await db.withExclusiveTransactionAsync(async (txn) => {
    const stmt = await txn.prepareAsync(
      'INSERT OR REPLACE INTO image_cache (url, bytes, last_access) VALUES ($url, $bytes, $last_access);'
    );
    try {
      for (const entry of entries) {
        await stmt.executeAsync({
          $url: entry.url,
          $bytes: entry.bytes,
          $last_access: entry.last_access,
        });
      }
    } finally {
      await stmt.finalizeAsync();
    }
  });
}

export async function getImageCacheEntries(): Promise<ImageCacheRow[]> {
  const db = await getDb();
  return db.getAllAsync<ImageCacheRow>(
    'SELECT url, bytes, last_access FROM image_cache ORDER BY last_access ASC;'
  );
}

export async function clearImageCacheEntries(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM image_cache;');
}

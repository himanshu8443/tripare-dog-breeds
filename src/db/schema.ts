import * as SQLite from 'expo-sqlite';

const DB_NAME = 'tripare_dog_breeds.db';
const LATEST_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrateToV1(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS groups (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS breeds (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      name_lower TEXT NOT NULL,
      group_id TEXT,
      size_band TEXT NOT NULL,
      coat_length TEXT NOT NULL,
      hypoallergenic INTEGER NOT NULL DEFAULT 0,
      good_with_children REAL,
      good_with_dogs REAL,
      good_with_strangers REAL,
      thumb_url TEXT,
      search_text TEXT NOT NULL,
      data_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_breeds_group_id ON breeds(group_id);
    CREATE INDEX IF NOT EXISTS idx_breeds_size_band ON breeds(size_band);
    CREATE INDEX IF NOT EXISTS idx_breeds_coat_length ON breeds(coat_length);
    CREATE INDEX IF NOT EXISTS idx_breeds_hypoallergenic ON breeds(hypoallergenic);

    CREATE TABLE IF NOT EXISTS sync_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS image_cache (
      url TEXT PRIMARY KEY NOT NULL,
      bytes INTEGER NOT NULL,
      last_access INTEGER NOT NULL
    );
  `);
}

export async function migrateDb(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await migrateToV1(db);
    await db.execAsync(`PRAGMA user_version = ${LATEST_VERSION}`);
  }
}

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(
        'PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;'
      );
      await migrateDb(db);
      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

export async function closeDb(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    await db.closeAsync();
    dbPromise = null;
  }
}

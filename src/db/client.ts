import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

export const DB_NAME = 'shikhara.db';

const sqlite = openDatabaseSync(DB_NAME);

export const db = drizzle(sqlite, { schema });
export const rawSqlite = sqlite;

import Database from 'better-sqlite3';
import path from 'path';

// Get the DB path. In development it will be in the project root.
const dbPath = path.join(process.cwd(), 'inventory.db');

// Initialize the DB
const db = new Database(dbPath, { verbose: console.log });
db.pragma('journal_mode = WAL');

// Create tables if they do not exist
db.exec(`
  CREATE TABLE IF NOT EXISTS boxes (
    id TEXT PRIMARY KEY,
    box_number INTEGER UNIQUE NOT NULL,
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    box_id TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (box_id) REFERENCES boxes (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS images (
    id TEXT PRIMARY KEY,
    box_id TEXT NOT NULL,
    file_path TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (box_id) REFERENCES boxes (id) ON DELETE CASCADE
  );
`);

export function getNextBoxNumber() {
  const row = db.prepare('SELECT MAX(box_number) as maxNum FROM boxes').get();
  return (row.maxNum || 0) + 1;
}

export default db;

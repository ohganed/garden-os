PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS plant_records (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, latin TEXT NOT NULL,
 identity_key TEXT NOT NULL, tier TEXT NOT NULL CHECK(tier IN ('CORE','CANDIDATE','RESEARCHED')),
 payload TEXT NOT NULL CHECK(json_valid(payload)),
 source_ref TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS plant_identity ON plant_records(identity_key);
CREATE INDEX IF NOT EXISTS plant_name ON plant_records(name);
CREATE INDEX IF NOT EXISTS plant_tier ON plant_records(tier);
CREATE TABLE IF NOT EXISTS plant_revisions (
 plant_id TEXT NOT NULL REFERENCES plant_records(id), revision INTEGER NOT NULL,
 payload TEXT NOT NULL CHECK(json_valid(payload)), source_ref TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(plant_id,revision)
);

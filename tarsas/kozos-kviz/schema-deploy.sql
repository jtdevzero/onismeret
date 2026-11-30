-- Idempotent structure for a fresh or already deployed quiz D1 database.
CREATE TABLE IF NOT EXISTS rooms (
  code TEXT PRIMARY KEY,
  host_token TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('stage','phones')),
  status TEXT NOT NULL DEFAULT 'lobby',
  round INTEGER NOT NULL DEFAULT 0,
  question_order TEXT NOT NULL,
  round_started INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  pack INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  room_code TEXT NOT NULL REFERENCES rooms(code),
  name TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  joined_at INTEGER NOT NULL,
  avatar TEXT NOT NULL DEFAULT '🦊'
);
CREATE INDEX IF NOT EXISTS players_room ON players(room_code);
CREATE TABLE IF NOT EXISTS answers (
  room_code TEXT NOT NULL,
  player_id TEXT NOT NULL,
  round INTEGER NOT NULL,
  choice INTEGER NOT NULL,
  answered_at INTEGER NOT NULL,
  round_started INTEGER NOT NULL,
  PRIMARY KEY(room_code,player_id,round)
);

CREATE TABLE IF NOT EXISTS quiz_api_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS quiz_api_limits_expiry ON quiz_api_limits(expires_at);

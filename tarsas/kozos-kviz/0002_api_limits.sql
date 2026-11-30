CREATE TABLE IF NOT EXISTS quiz_api_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS quiz_api_limits_expiry ON quiz_api_limits(expires_at);

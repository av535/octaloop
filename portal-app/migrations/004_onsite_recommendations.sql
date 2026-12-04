-- Portal: on-site AEO recommendations (changes the client makes on their own site).
-- Apply to production D1 (octaloop-portal) at merge, before the production Worker deploy.
-- Do not seed production from this file. Staging Demo Client rows are inserted separately.
CREATE TABLE IF NOT EXISTS onsite_recommendations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('High', 'Medium', 'Low')),
  pages TEXT NOT NULL DEFAULT '',            -- newline-separated http(s) URLs; empty = sitewide
  why TEXT NOT NULL DEFAULT '',              -- why it matters for AEO
  how_to TEXT NOT NULL DEFAULT '',           -- short steps, one per line
  status TEXT NOT NULL DEFAULT 'Suggested' CHECK (status IN ('Suggested', 'In progress', 'Done')),
  added_on TEXT NOT NULL DEFAULT (date('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_onsite_client ON onsite_recommendations(client_id, priority, status);

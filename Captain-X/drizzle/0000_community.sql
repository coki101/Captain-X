CREATE TABLE IF NOT EXISTS ballots (
  visitor TEXT PRIMARY KEY,
  theory TEXT NOT NULL CHECK (theory IN ('insider','villain','traveler','unknown'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  visitor TEXT NOT NULL,
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS posts_recent ON posts(created DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS posts_visitor ON posts(visitor, created DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS reactions (
  visitor TEXT NOT NULL,
  post TEXT NOT NULL,
  PRIMARY KEY (visitor, post)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS reactions_post ON reactions(post);

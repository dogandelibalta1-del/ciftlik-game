CREATE TABLE users (
 id TEXT PRIMARY KEY, name TEXT COLLATE NOCASE UNIQUE NOT NULL, email TEXT UNIQUE, password TEXT,
 verified INTEGER NOT NULL DEFAULT 0, farm TEXT NOT NULL, avatar INTEGER NOT NULL DEFAULT 0,
 joined INTEGER NOT NULL, external TEXT UNIQUE, flags INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE sessions (digest TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, until_ms INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX sessions_owner ON sessions(owner);
--> statement-breakpoint
CREATE TABLE tickets (digest TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, purpose TEXT NOT NULL, until_ms INTEGER NOT NULL, UNIQUE(owner,purpose));
--> statement-breakpoint
CREATE TABLE farms (
 owner TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, rev INTEGER NOT NULL,
 data TEXT NOT NULL, updated INTEGER NOT NULL, level INTEGER NOT NULL, xp INTEGER NOT NULL,
 harvest INTEGER NOT NULL, week TEXT NOT NULL, made INTEGER NOT NULL, gold INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX xp_rank ON farms(xp DESC);
--> statement-breakpoint
CREATE INDEX yield_rank ON farms(harvest DESC);
--> statement-breakpoint
CREATE INDEX week_rank ON farms(week,made DESC);
--> statement-breakpoint
CREATE TABLE ledger (owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, nonce TEXT NOT NULL, rev INTEGER NOT NULL, kind TEXT NOT NULL, delta INTEGER NOT NULL, at INTEGER NOT NULL, ms INTEGER NOT NULL, PRIMARY KEY(owner,nonce), UNIQUE(owner,rev));
--> statement-breakpoint
CREATE INDEX ledger_time ON ledger(at);
--> statement-breakpoint
CREATE TABLE ties (a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL,day TEXT NOT NULL, PRIMARY KEY(a,b,kind),CHECK (a<>b));
--> statement-breakpoint
CREATE INDEX incoming ON ties(b,kind);
--> statement-breakpoint
CREATE TABLE limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, until_ms INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE settings (key TEXT PRIMARY KEY, data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE audit (seq INTEGER PRIMARY KEY AUTOINCREMENT, admin TEXT NOT NULL, subject TEXT NOT NULL, detail TEXT NOT NULL, at INTEGER NOT NULL);

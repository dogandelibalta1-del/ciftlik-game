import { DatabaseSync } from 'node:sqlite'
import { readdirSync, readFileSync } from 'node:fs'
// The same prepared statements power the D1 Worker and the local integration suite.
export function sqlite(file = ':memory:') {
  const db = new DatabaseSync(file)
  db.exec(
    'PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS migrations(name TEXT PRIMARY KEY)',
  )
  for (const file of readdirSync('drizzle')
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    if (db.prepare('SELECT 1 FROM migrations WHERE name=?').get(file)) continue
    db.exec('BEGIN IMMEDIATE')
    db.exec(readFileSync('drizzle/' + file, 'utf8'))
    db.prepare('INSERT INTO migrations VALUES(?)').run(file)
    db.exec('COMMIT')
  }
  function prepare(sql, args = []) {
    const stmt = db.prepare(sql)
    return {
      bind: (...a) => prepare(sql, a),
      first: async (k) => {
        const row = stmt.get(...args)
        return (k ? row?.[k] : row) ?? null
      },
      all: async () => ({ results: stmt.all(...args) }),
      run() {
        return { meta: stmt.run(...args) }
      },
    }
  }
  return {
    prepare,
    async batch(queries) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = queries.map((q) => q.run())
        db.exec('COMMIT')
        return result
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
    close: () => db.close(),
  }
}

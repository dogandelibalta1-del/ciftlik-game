// Exercises the compiled code in process. No HTTP traffic, no live players or live resources.
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
import { sqlite } from '../scripts/sqlite.mjs'
for (const n of [100, 1000, 2000]) {
  const DB = sqlite()
  const results = { users: n }
  for (const path of ['state', 'act']) {
    const start = performance.now()
    const times = await Promise.all(
      Array.from({ length: n }, async (_, i) => {
        const time = performance.now()
        const req = new Request('https://local.test/api/' + path, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://local.test',
            'oai-authenticated-user-id': 'test-player-' + i,
          },
          body: JSON.stringify(
            path === 'state'
              ? {}
              : { op: 'plow', cells: [{ x: 0, y: 6 }], rev: 0, nonce: crypto.randomUUID() },
          ),
        })
        const res = await worker.fetch(req, { DB })
        const v = await res.json()
        assert.equal(res.status, 200, v.error)
        assert.equal(v.farm.gold, path === 'state' ? 1000 : 999)
        assert.equal(v.rev, path === 'state' ? 0 : 1)
        return performance.now() - time
      }),
    )
    times.sort((a, b) => a - b)
    results[path] = {
      wall_ms: Math.round(performance.now() - start),
      p95_ms: Math.round(times[Math.ceil(n * 0.95) - 1]),
    }
  }
  assert.equal(await DB.prepare('SELECT COUNT(*) n FROM ledger').first('n'), n)
  DB.close()
  console.log(JSON.stringify(results))
}

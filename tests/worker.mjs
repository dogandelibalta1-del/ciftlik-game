import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
test('Üretim Worker derlemesi · D1, kimlik, ilk kayıt, tekrar ve yetkiler', async () => {
  const env = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      scriptPath: 'dist/server/index.js',
      compatibilityDate: '2026-11-01',
      d1Databases: ['DB'],
      bindings: { FARM_OWNER_EMAIL: 'owner@example.test' },
    }),
  )
  try {
    const d1 = await env.getD1Database('DB')
    for (const file of readdirSync('drizzle').sort())
      for (const sql of readFileSync('drizzle/' + file, 'utf8').split('--> statement-breakpoint'))
        await d1.prepare(sql.trim()).run()
    const req = async (path, data = {}, id = 'owner') => {
      const headers = { 'Content-Type': 'application/json', Origin: 'https://yonca.test' }
      if (id) {
        headers['oai-authenticated-user-id'] = id
        headers['oai-authenticated-user-email'] = id + '@example.test'
      }
      const r = await env.dispatchFetch('https://yonca.test/api/' + path, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      })
      return { status: r.status, body: await r.json() }
    }
    assert.match(await (await env.dispatchFetch('https://yonca.test/')).text(), /Yonca Vadisi/)
    assert.equal((await req('state', {}, '')).status, 401)
    const owner = await req('state')
    assert.equal(owner.status, 200, owner.body.error)
    assert.ok(owner.body.dev && owner.body.manager)
    const buyer = await req('state', {}, 'visitor')
    assert.ok(buyer.body.farm.gold === 1000 && !buyer.body.manager && !buyer.body.dev)
    const command = { rev: 0, nonce: crypto.randomUUID(), op: 'plow', cells: [{ x: 0, y: 6 }] }
    const result = await req('act', command)
    assert.equal(result.status, 200, result.body.error)
    assert.equal(result.body.farm.gold, 999)
    assert.ok((await req('act', command)).body.replay)
    assert.equal((await req('state')).body.farm.gold, 999)
    assert.equal((await req('state', {}, 'visitor')).body.farm.gold, 1000)
    assert.equal((await req('admin', { op: 'overview' }, 'visitor')).status, 403)
    assert.equal((await req('admin', { op: 'overview' })).body.players.length, 2)
    const profile = await req('social', { op: 'visit', other: buyer.body.user.id })
    assert.equal(profile.status, 200)
    assert.ok(!profile.body.farm)
  } finally {
    await env.dispose()
  }
})

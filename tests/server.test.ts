import { test } from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error: The Node SQLite adapter is used only in tests and development.
import { sqlite } from '../scripts/sqlite.mjs'
import worker from '../src/server/index.ts'
import type { Env } from '../src/server/store.ts'
const password = 'synthetic-test-only'
function suite() {
  const db = sqlite()
  const env: Env = { DB: db, LOCAL_CODES: true }
  function client() {
    let cookie = '',
      rev = 0
    async function post(path: string, payload: any = {}, status = 200, origin = 'https://farm.test') {
      const req = new Request('https://farm.test/api/' + path, {
        method: 'POST',
        headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const res = await worker.fetch(req, env)
      const v: any = await res.json()
      assert.equal(res.status, status, JSON.stringify(v).slice(0, 160))
      if (res.headers.has('set-cookie')) {
        const s = res.headers.get('set-cookie')!
        assert.match(s, /HttpOnly; Secure; SameSite=Lax/)
        cookie = s.split(';')[0]
      }
      if (typeof v.rev === 'number') rev = v.rev
      return v
    }
    async function signup(name: string) {
      let result = await post('register', {
        name,
        email: name + '@example.test',
        password,
        farm: 'Test Vadisi',
      })
      const { local } = await post('resend')
      assert.ok(local)
      await post('verify', { code: local })
      await post('verify', { code: local }, 400)
      return result.user.id
    }
    function op(path: string, data: any, status = 200) {
      return post(path, { rev, nonce: crypto.randomUUID(), ...data }, status)
    }
    return { post, signup, op }
  }
  return { env, db, client }
}
test('Kayıt, doğrulama, ayrı oturum, yeniden giriş, şifre sıfırlama, oturum iptali, silme', async () => {
  const { client, db } = suite(),
    a = client(),
    b = client()
  const id = await a.signup('testA'),
    email = 'testA@example.test'
  let stored = await db.prepare('SELECT password FROM users WHERE id=?').bind(id).first('password')
  assert.ok(stored && !stored.includes(password))
  await a.op('act', { op: 'buy', id: 'a0', cells: [{ x: 0, y: 7 }] })
  await b.post('login', { email, password, remember: true })
  const other = await b.post('state')
  assert.equal(other.farm.gold, 940)
  assert.equal(other.rev, 1)
  await a.post('logout')
  await a.post('state', {}, 401)
  const code = (await a.post('forgot', { email })).local
  await a.post('reset', { code, password: password + '2' })
  await b.post('state', {}, 401)
  await b.post('login', { email, password }, 401)
  await b.post('login', { email, password: password + '2' })
  await b.post('delete', { password: password + '2' })
  await b.post('state', {}, 401)
  assert.equal(await db.prepare('SELECT count(*) n FROM farms').first('n'), 0)
  db.close()
})
test('Aynı istek, eski sürüm, negatif miktar, doğrudan para yazma ve rol kontrolleri', async () => {
  const { client, db, env } = suite(),
    a = client()
  const id = await a.signup('testA')
  await a.post('state', {}, 403, 'https://example.test')
  const request = { op: 'daily', rev: 0, nonce: crypto.randomUUID(), gold: 999999 }
  assert.equal((await a.post('act', request)).farm.gold, 1075)
  assert.ok((await a.post('act', request)).replay)
  await a.op('act', { op: 'daily' }, 400)
  await a.op('act', { op: 'sell', id: 's0', qty: -3 }, 400)
  await a.op('act', { op: 'buy', id: 'a0', cells: [{ x: 0, y: 5 }], rev: 0 }, 409)
  await a.op('act', { op: 'harvest', cells: [{ x: 9, y: 4 }], now: 1e15 }, 400)
  await a.op('act', { op: 'buy', id: 'a1', cells: [{ x: 0, y: 5 }] }, 400)
  await a.op('act', { op: 'buy', id: 'a0', cells: [{ x: 5, y: 4 }] }, 400)
  await a.post('admin', { op: 'overview' }, 403)
  env.ADMIN_ID = id
  await a.post('admin', { op: 'art', id: 's0' }, 403)
  await a.post('admin', { op: 'news', text: 'Hasat zamanı' })
  await a.post('admin', {
    op: 'item',
    name: 'Yaz çileği',
    id: 's0',
    price: 5,
    level: 1,
    minutes: 10,
    sale: 25,
    xp: 2,
    plant: 1,
    create: true,
    season: 2,
  })
  env.DEVELOPER_ID = id
  await a.post('admin', {
    op: 'art',
    id: 's0',
    x: 4,
    y: 0,
    ax: 50,
    ay: 100,
    scale: 90,
    layer: 0,
    frames: 1,
  })
  const state = await a.post('state')
  assert.equal(state.rules.art.s0.x, 4)
  assert.equal(state.farm.gold, 1075)
  assert.ok(Object.keys(state.rules.items)[0].startsWith('custom'))
  assert.equal((await a.post('admin', { op: 'overview' })).log.length, 4)
  db.close()
})
test('Gerçek çiftlikler arasında ziyaret, komşuluk, hediye sınırı, sulama, engel ve sıralama', async () => {
  const { client, db } = suite(),
    a = client(),
    b = client()
  const alice = await a.signup('Alice'),
    bob = await b.signup('Bora')
  const list = await a.post('directory', { sort: 'made', term: 'Bo' })
  assert.equal(list.users.length, 1)
  await a.op('social', { op: 'ask', other: bob })
  await b.post('state')
  await b.op('social', { op: 'accept', other: alice })
  await a.post('state')
  const v = await a.post('social', { op: 'visit', other: bob })
  assert.ok(v.friend)
  assert.ok(!v.profile.email && !v.stock && !v.gold)
  await a.op('social', { op: 'move', other: bob, uid: 1, cells: [{ x: 0, y: 0 }] }, 400)
  await a.op('social', { op: 'like', other: bob })
  await a.op('social', { op: 'gift', other: bob })
  await a.op('social', { op: 'gift', other: bob }, 400)
  const before = (await b.post('state')).farm
  assert.equal(before.gold, 1015)
  await a.op('social', { op: 'water', other: bob })
  await a.op('social', { op: 'water', other: bob }, 400)
  const after = (await b.post('state')).farm
  assert.ok(after.pieces.some((o: any, i: number) => o.end < before.pieces[i].end))
  await b.op('social', { op: 'block', other: alice })
  await a.post('social', { op: 'visit', other: bob }, 400)
  assert.equal((await a.post('directory')).users.length, 1)
  db.close()
})
test('İki eşzamanlı harcama, yalnızca tek geçerli revizyon', async () => {
  const { client, db } = suite(),
    a = client()
  await a.signup('Alice')
  let result = await Promise.allSettled(
    [0, 1].map((y) => a.op('act', { op: 'buy', id: 'a0', rev: 0, cells: [{ x: 0, y }] })),
  )
  assert.equal(result.filter((x) => x.status === 'fulfilled').length, 1)
  assert.equal((await a.post('state')).farm.gold, 940)
  assert.equal(await db.prepare('SELECT count(*) n FROM ledger').first('n'), 1)
  db.close()
})
test('Yanıt kaybından sonra aynı komutun geri gönderilmesi, farklı komutun çakışması', async () => {
  const { client, db } = suite(),
    a = client()
  await a.signup('Yolcu')
  const p = { op: 'plow', cells: [{ x: 1, y: 0 }], nonce: crypto.randomUUID(), rev: 0 }
  await a.post('act', p)
  const res = await a.post('act', p)
  assert.ok(res.replay)
  assert.equal(res.farm.gold, 999)
  await a.post('act', { ...p, nonce: crypto.randomUUID() }, 409)
  assert.equal((await a.post('state')).farm.gold, 999)
  db.close()
})
test('Yarışma puanları, görev ödülü, dönem değişimi ve ayrı tabanlı atölye kopyası', async () => {
  const { client, db, env } = suite(),
    a = client()
  const id = await a.signup('Yonca')
  env.ADMIN_ID = id
  env.DEVELOPER_ID = id
  await a.post('admin', { op: 'event', days: 4, prize: 50, title: 'Kış sofrası', target: 2 })
  await a.op('act', {
    op: 'harvest',
    cells: [
      { x: 3, y: 6 },
      { x: 4, y: 6 },
    ],
  })
  assert.equal((await a.post('directory', { sort: 'contest' })).users[0].score, 2)
  await a.op('act', { op: 'claim', id: 'event' })
  await a.op('act', { op: 'claim', id: 'event' }, 400)
  await a.post('admin', { op: 'event', days: 3, prize: 80, title: 'Pazar', target: 3 })
  assert.equal((await a.post('directory', { sort: 'contest' })).users[0].score, 0)
  const art = {
    op: 'art',
    id: 'home',
    name: 'Konak',
    create: true,
    w: 4,
    h: 4,
    price: 200,
    level: 1,
    scale: 104,
    frames: 1,
    x: -3,
    y: 0,
    ax: 50,
    ay: 100,
    layer: 0,
  }
  await a.post('admin', art)
  const { rules } = await a.post('state')
  const [key] = Object.keys(rules.items)
  assert.equal(rules.items[key].w, 4)
  assert.equal(rules.art[key].x, -3)
  assert.ok(!rules.items.home)
  await a.post('admin', { ...art, w: -1 }, 400)
  db.close()
})

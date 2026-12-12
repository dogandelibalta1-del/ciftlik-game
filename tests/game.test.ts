import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { base, recipes, progress, sizes, day, week } from '../src/game/catalog.ts'
import {
  start,
  apply,
  validCells,
  level,
  status,
  plantStage,
  orders,
  goals,
  value,
  used,
} from '../src/game/farm.ts'
import { Board, depth, iso, grid, line, fenceLine } from '../src/game/space.ts'
import type { Action, Farm } from '../src/game/farm.ts'
const t = Date.UTC(2026, 11, 12, 11)
const game = (f: Farm, a: Action, ms = 0) => apply(f, a, t + ms, base)
const cells = [
  { x: 0, y: 6 },
  { x: 0, y: 7 },
  { x: 0, y: 6 },
  { x: 2, y: 2 },
]
test('Yeni çiftlik, çakışmasız başlangıç ve tüm çizimler', () => {
  const f = start(t),
    b = new Board(12, [], base)
  assert.deepEqual([f.gold, f.gems, level(f), f.size], [1000, 10, 1, 12])
  for (const p of f.pieces) {
    assert.ok(b.fits(p), JSON.stringify(p))
    b.put(p)
  }
  const art = JSON.parse(readFileSync('src/web/atlas.json', 'utf8'))
  const counts = ['seed', 'tree', 'animal', 'building', 'factory', 'decor', 'tool', 'special'].map(
    (k) => Object.values(base).filter((i) => i.cat === k).length,
  )
  assert.deepEqual(counts, [30, 15, 11, 15, 11, 50, 5, 2])
  for (const item of Object.values(base))
    assert.ok(art[item.art] || /^(path|rail)/.test(item.art), item.art)
  for (let n = 0; n < 11; n++) for (let k of ['walk', 'feed', 'life']) assert.ok(art[k + n])
})
test('İzometrik dönüşüm, derinlik ve 64 × 64 dolu arazi', () => {
  for (let x = -10; x < 70; x++)
    for (let y = -10; y < 70; y++) {
      const q = iso(x + 0.25, y + 0.75)
      assert.deepEqual(grid(q.x, q.y), { x: x + 0.25, y: y + 0.75 })
    }
  const list = [
    { id: 'home', uid: 1, x: 2, y: 2 },
    { id: 't0', uid: 2, x: 1, y: 4 },
    { id: 't0', uid: 3, x: 5, y: 2 },
  ]
  assert.deepEqual(
    depth(list, base).map((p) => p.uid),
    [2, 1, 3],
  )
  const full = line({ x: 0, y: 0 }, { x: 63, y: 63 }, true).map((p, uid) => ({ ...p, uid, id: 't0' }))
  const then = performance.now(),
    sorted = depth(full, base)
  assert.equal(new Set(sorted.map((o) => o.uid)).size, 4096)
  console.log('4096 parça derinlik hesabı (ms)', Math.round(performance.now() - then))
})
test('Tekrarlı toplu sürme ve ekim ücretleri, 6 saniyelik ilk çilek, normal süre, anız ve solma', () => {
  const f = start(t)
  assert.equal(validCells(f, { op: 'plow', cells }, t, base).cost, 2)
  game(f, { op: 'plow', cells })
  game(f, { op: 'seed', cells, id: 's0' })
  const [a, b] = f.pieces.slice(-2)
  assert.equal(f.gold, 984)
  assert.equal(a.end, t + 6000)
  assert.equal(b.end, t + 300000)
  assert.deepEqual(
    [0, 1000, 3000, 4500, 6000].map((ms) => plantStage(a, t + ms)),
    [0, 1, 2, 3, 4],
  )
  assert.throws(() => game(f, { op: 'harvest', cells }, 5999))
  game(f, { op: 'harvest', cells }, 6000)
  assert.equal(f.stock.s0, 1)
  assert.equal(status(a, t + 6000), 'Anız')
  assert.throws(() => game(f, { op: 'harvest', cells }, 6000))
  assert.equal(plantStage(b, b.wilt!), 5)
  game(f, { op: 'plow', cells }, b.wilt! - t)
  assert.equal(f.stats.plow, 4)
})
test('Tüm tohumların ekonomik döngüsü, net gelir, bakiye, seviye sınırı', () => {
  const f = start(t)
  let min = f.gold
  const points = line({ x: 2, y: 10 }, { x: 7, y: 10 }, true)
  for (let i = 0; i < 60; i++) {
    let ms = i * 360000
    game(f, { op: 'plow', cells: points }, ms)
    game(f, { op: 'seed', cells: points, id: 's0' }, ms)
    min = Math.min(min, f.gold)
    game(f, { op: 'harvest', cells: points }, ms + 300000)
    game(f, { op: 'sell', id: 's0', qty: 6 }, ms + 300000)
  }
  console.log('60 tur, 360 çilek', { min, gold: f.gold, level: level(f) })
  assert.ok(min > 0 && level(f) > 5)
  assert.equal(progress(1e12).level, 100)
  for (const i of Object.values(base)) {
    if (i.cat === 'seed') assert.ok(i.sale > i.price + 1 && i.minutes >= 5)
    if (i.cat === 'land' || i.cat === 'seed') continue
    assert.ok(i.price > Math.floor(i.price / 2))
  }
  for (const r of recipes)
    assert.ok(
      r.sale > r.cost + Object.entries(r.inputs).reduce((a, [k, v]) => a + value(base, k) * v, 0),
      r.id,
    )
  f.gold = 0
  assert.throws(() => game(f, { op: 'buy', id: 'a0', cells: [{ x: 0, y: 0 }] }))
})
test('Yol, çit, iç kenar, bina çakışması ve çit döndürme', () => {
  const f = start(t)
  f.xp = 8000
  const edges = fenceLine({ x: 0, y: 9 }, { x: 3, y: 9 })
  game(f, { op: 'buy', id: 'f0', cells: edges })
  assert.equal(f.gold, 991)
  assert.throws(() => game(f, { op: 'buy', id: 'f0', cells: edges }))
  assert.throws(() => game(f, { op: 'buy', id: 'coop', cells: [{ x: 0, y: 8 }] }))
  game(f, { op: 'rotate', uid: f.seq })
  assert.equal(f.pieces.at(-1)?.dir, 1)
  game(f, { op: 'buy', id: 'r2', cells })
  assert.equal(f.pieces.filter((p) => p.id === 'r2').length, 2)
  assert.throws(() => game(f, { op: 'move', uid: 1, cells: [{ x: 0, y: 6 }] }))
})
test('Depo, geri alma, satış, arazi genişletme ve sabit koordinatlar', () => {
  const f = start(t)
  f.xp = 2e7
  f.gold = 5e7
  const before = structuredClone(f.pieces)
  for (const size of sizes.slice(1)) game(f, { op: 'expand', id: 'land' + size })
  assert.equal(f.size, 64)
  assert.deepEqual(f.pieces, before)
  game(f, { op: 'move', uid: 1, cells: [{ x: 24, y: 9 }] })
  game(f, { op: 'undo' })
  assert.equal(f.pieces.find((o) => o.uid === 1)?.x, 2)
  game(f, { op: 'store', uids: [1, 2] })
  assert.equal(used(f), 2)
  game(f, { op: 'restore', uid: 2, cells: [{ x: 10, y: 22 }] })
  assert.throws(() => game(f, { op: 'restore', uid: 2, cells: [{ x: 34, y: 22 }] }))
  game(f, { op: 'resell', uids: [2] })
  assert.throws(() => game(f, { op: 'resell', uids: [2] }))
  game(f, { op: 'capacity' })
  assert.equal(f.capacity, 120)
})
test('Elma döngüsü, yumurta, yem, reçel kuyruğu, depo sınırı', () => {
  const f = start(t)
  game(f, {
    op: 'harvest',
    cells: [
      { x: 1, y: 6 },
      { x: 8, y: 4 },
    ],
  })
  assert.equal(f.stock.a0, 1)
  assert.equal(f.stock.t0, 1)
  game(f, { op: 'feed', uid: 4 })
  game(
    f,
    {
      op: 'harvest',
      cells: [
        { x: 1, y: 6 },
        { x: 8, y: 4 },
      ],
    },
    1800000,
  )
  assert.equal(f.stock.a0, 2)
  assert.equal(f.stock.t0, 2)
  game(f, { op: 'buy', id: 'jam', cells: [{ x: 0, y: 8 }] })
  const uid = f.seq
  game(f, { op: 'harvest', cells: line({ x: 5, y: 6 }, { x: 6, y: 8 }, true) })
  const put = { op: 'queue', uid, recipe: 'berry' }
  game(f, put)
  game(f, put)
  assert.throws(() => game(f, put))
  assert.throws(() => game(f, { op: 'store', uids: [uid] }))
  assert.throws(() => game(f, { op: 'take', uid }, 479999))
  game(f, { op: 'take', uid }, 480000)
  game(f, { op: 'take', uid }, 960000)
  game(f, { op: 'upgrade', uid }, 960000)
  assert.equal(f.stock.berry, 2)
  f.capacity = used(f)
  assert.throws(() => game(f, { op: 'harvest', cells: [{ x: 3, y: 6 }] }))
})
test('Tek seferlik görev, sipariş ve İstanbul gece yarısında günlük seri', () => {
  const f = start(t)
  game(f, { op: 'harvest', cells: line({ x: 5, y: 6 }, { x: 6, y: 8 }, true) })
  assert.ok(orders(f, base).some((r) => r.id === 's0'))
  game(f, { op: 'order', id: 's0' })
  assert.equal(f.orders, 1)
  game(f, { op: 'claim', id: 'harvest' })
  assert.throws(() => game(f, { op: 'claim', id: 'harvest' }))
  game(f, { op: 'daily' })
  assert.throws(() => game(f, { op: 'daily' }))
  for (let i = 1; i < 7; i++) game(f, { op: 'daily' }, i * 86400000)
  assert.equal(f.streak, 7)
  assert.ok(f.stored.find((v) => v.id === 'd49'))
  assert.equal(day(t + 36000000), '2026-12-13')
  assert.notEqual(week(t), week(t + 2 * 86400000))
  assert.ok(goals(f, base, t).length > 10)
})
test('Çit ve evin toplu taşınması, engelde tüm seçimi koruma ve tek adımda geri alma', () => {
  const f = start(t)
  f.size = 24
  const fence = f.pieces.find((p) => p.id === 'f0' && p.x === 2)!
  const selected = [1, fence.uid],
    initial = structuredClone(f.pieces.filter((p) => selected.includes(p.uid)))
  assert.throws(() => game(f, { op: 'group', uids: selected, cells: [{ x: 5, y: 0 }] }))
  assert.deepEqual(
    f.pieces.filter((p) => selected.includes(p.uid)),
    initial,
  )
  game(f, { op: 'group', uids: selected, cells: [{ x: 13, y: 13 }] })
  assert.equal(f.pieces.find((p) => p.uid === 1)?.x, 15)
  assert.equal(f.pieces.find((p) => p.uid === fence.uid)?.y, 14)
  game(f, { op: 'undo' })
  assert.deepEqual(
    f.pieces.filter((p) => selected.includes(p.uid)),
    initial,
  )
  assert.throws(() => game(f, { op: 'undo' }))
})
test('İşlenmiş ürünlerden sonra koleksiyonlar, depoda geçen süre ve fiyat uyuşmazlığı', () => {
  const f = start(t)
  f.found.push('berry', 'flour')
  assert.ok(goals(f, base, t).some((v) => v.id === 'badge6' && v.n === 0))
  assert.throws(() => game(f, { op: 'plow', cells, quoted: 0 }))
  assert.equal(f.gold, 1000)
  game(f, { op: 'store', uids: [5] })
  game(f, { op: 'restore', uid: 5, cells: [{ x: 9, y: 4 }] }, 1800000)
  assert.equal(f.pieces.at(-1)?.end, t + 2700000)
  assert.throws(() => game(f, { op: 'harvest', cells: [{ x: 9, y: 4 }] }, 1800000))
})
test('Yılbaşı hedefi, tek ödül ve sonraki kışa sıfırlama', () => {
  const t1 = Date.UTC(2026, 11, 31),
    f = start(t1)
  assert.ok(!goals(f, base, t).some((g) => g.id === 'newyear'))
  apply(f, { op: 'harvest', cells: [{ x: 5, y: 6 }] }, t1, base)
  assert.equal(f.stats.newyear, 1)
  f.stats.newyear = 24
  apply(f, { op: 'claim', id: 'newyear' }, t1 + 86400000, base)
  assert.ok(f.stored.some((p) => p.id === 'd21'))
  assert.throws(() => apply(f, { op: 'claim', id: 'newyear' }, t1 + 86400000, base))
  apply(f, { op: 'daily' }, Date.UTC(2027, 11, 26), base)
  assert.ok(!f.claimed.includes('newyear'))
  assert.equal(f.stats.newyear, 0)
})
test('Tüm üretim tarifleri ve tüm meyve ile hayvan ürünleri için atlas eşleşmesi', async () => {
  const { goods } = await import('../src/game/catalog.ts')
  const art = JSON.parse(readFileSync('src/web/atlas.json', 'utf8'))
  for (const id of [
    ...recipes.map((r) => r.id),
    ...Object.keys(base).filter((k) => ['animal', 'tree'].includes(base[k].cat)),
  ]) {
    const item = goods(base, id)
    assert.ok(art[item.art] && /^(orchard|produce)/.test(item.art), id)
  }
  for (let i = 0; i < 30; i++) assert.ok(art['young' + i] && art['crop' + i])
})

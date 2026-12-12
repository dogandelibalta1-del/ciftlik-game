import { goals, orders } from './missions.ts'
export * from './missions.ts'
import { used, cut, value, storeGift } from './inventory.ts'
export * from './inventory.ts'
import { status, ready } from './growth.ts'
export * from './growth.ts'
import {
  seasonKey,
  winterHoliday,
  refresh,
  level,
  count,
  earn,
  dailyPrizes,
  nextDay,
} from './progression.ts'
export * from './progression.ts'
import { base, day, week, season, economy, recipes, sizes } from './catalog.ts'
import type { Catalog, Rules } from './catalog.ts'
import { Board, edge } from './space.ts'
import type { Piece, Point } from './space.ts'
export type Farm = {
  gold: number
  gems: number
  xp: number
  size: number
  seq: number
  pieces: Piece[]
  stored: Piece[]
  stock: Record<string, number>
  capacity: number
  stats: Record<string, number>
  found: string[]
  claimed: string[]
  today: string
  week: string
  streak: number
  last: string
  tutorial: number
  free: number
  undo?: Piece[]
  orders: number
  season: string
  gifts: string[]
  campaign?: number
}
export type Cell = Point & { dir?: number }
export type Action = {
  op: string
  id?: string
  uid?: number
  cells?: Cell[]
  uids?: number[]
  qty?: number
  quoted?: number
  recipe?: string
  rev?: number
  nonce?: string
}
export function check(test: unknown, msg = 'Geçersiz işlem.'): asserts test {
  if (!test) throw new Error(msg)
}
export function start(t: number): Farm {
  let f: Farm = {
    gold: economy.gold,
    gems: economy.gems,
    xp: 0,
    size: 12,
    seq: 0,
    pieces: [],
    stored: [],
    stock: {},
    capacity: economy.capacity,
    stats: {},
    found: [],
    claimed: [],
    today: day(t),
    week: week(t),
    streak: 0,
    last: '',
    tutorial: 0,
    free: 0,
    orders: 0,
    season: seasonKey(t),
    gifts: [],
  }
  function put(id: string, x: number, y: number, data: Partial<Piece> = {}) {
    f.pieces.push({ uid: ++f.seq, id, x, y, paid: 0, ...data })
    if (id !== 'plot' && !f.found.includes(id)) f.found.push(id)
  }
  put('home', 2, 2)
  put('barn', 7, 1)
  put('t0', 1, 6, { start: t - 1800000, end: t })
  put('a0', 8, 4, { start: t - 900000, end: t })
  put('a0', 9, 4, { start: t, end: t + 900000 })
  put('d45', 1, 4)
  put('d11', 2, 7)
  put('d12', 10, 2)
  put('d19', 5, 4)
  put('d0', 3, 1)
  put('d1', 6, 2)
  put('d0', 1, 3)
  for (let x = 2; x <= 10; x++) put('r1', x, 5)
  for (let y = 6; y <= 10; y++) put('r1', 9, y)
  for (let x = 3; x <= 8; x++)
    for (let y = 6; y <= 8; y++) {
      let crop = ['s4', 's4', 's0', 's0', 's3', 's1'][x - 3],
        span = base[crop].minutes * 60000
      let end = t + (x === 8 ? Math.round(span * 0.45) : 0)
      put('plot', x, y, y === 8 && x > 6 ? {} : { crop, start: end - span, end, wilt: end + 86400000 })
    }
  for (let i = 1; i < 6; i++) {
    put('f0', i, 1)
    put('f0', 1, i, { dir: 1 })
  }
  for (let i = 7; i < 11; i++) {
    put('f0', i, 1)
    put('f0', 11, i - 6, { dir: 1 })
  }
  for (let i = 3; i < 8; i++) put('f0', i, 10)
  return f
}
export function validCells(f: Farm, a: Action, t: number, c: Catalog) {
  const b = new Board(f.size, f.pieces, c),
    id = a.id || '',
    i = c[id],
    seen = new Set<string>(),
    valid: Cell[] = []
  for (let p of a.cells || []) {
    const { x, y, dir = 0 } = p
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < 0 ||
      y < 0 ||
      x > f.size ||
      y > f.size ||
      ![0, 1].includes(dir)
    )
      continue
    let k = edge(x, y, i?.cat === 'fence' ? dir : 0)
    if (seen.has(k)) continue
    seen.add(k)
    let o = b.get(x, y)
    if (a.op === 'plow') {
      if (!(o ? o.id === 'plot' && (o.used || status(o, t) === 'Soldu') : x < f.size && y < f.size))
        continue
    } else if (a.op === 'seed') {
      if (i?.cat !== 'seed' || !o || status(o, t) !== 'Sürülmüş') continue
    } else if (a.op === 'harvest') {
      if (!o || !ready(o, t) || o.queue) continue
    } else if (a.op === 'buy') {
      if (!i || i.cat === 'land' || i.cat === 'seed' || (dir && !i.rotate)) continue
      const piece = { uid: 0, id, x, y, dir }
      if (!b.fits(piece)) continue
      b.put(piece)
    } else continue
    valid.push({ x, y, dir })
  }
  let qty = valid.length,
    free = a.op === 'seed' && id === 's0' ? Math.min(qty, f.free) : 0
  let price = a.op === 'plow' ? economy.plow : a.op === 'harvest' ? 0 : i?.price || 0
  return { valid, free, cost: (qty - free) * price }
}
export function canMove(f: Farm, o: Piece, x: number, y: number, dir: number, c: Catalog) {
  return (
    (!dir || (c[o.id]?.rotate && dir === 1)) &&
    new Board(
      f.size,
      f.pieces.filter((p) => p.uid !== o.uid),
      c,
    ).fits({ ...o, x, y, dir })
  )
}
export function apply(f: Farm, a: Action, t: number, c: Catalog, rules: Rules = {}) {
  refresh(f, t, rules)
  const op = a.op,
    id = a.id || '',
    i = c[id],
    o = f.pieces.find((p) => p.uid === a.uid),
    m = o && c[o.id],
    qty = a.qty ?? 1
  const old = f.gold,
    prev = f.xp
  let message = '',
    points: Point[] = []
  function spend(n: number, premium = false) {
    check(Number.isSafeInteger(n) && n >= 0)
    const k = premium ? 'gems' : 'gold'
    check(f[k] >= n, premium ? 'Elmasın yetmiyor.' : 'Altının yetmiyor.')
    f[k] -= n
  }
  function discover(k: string) {
    if (!f.found.includes(k)) f.found.push(k)
  }
  function add(k: string) {
    check(used(f) < f.capacity, 'Depo dolu. Önce ürün sat.')
    f.stock[k] = (f.stock[k] || 0) + 1
    if (c[k]) discover(k)
  }
  function remove(k: string, n: number) {
    check(Number.isSafeInteger(n) && n > 0 && (f.stock[k] || 0) >= n, 'Depoda yeterli ürün yok.')
    f.stock[k] -= n
  }
  function unlock() {
    check(i && i.level <= level(f), 'Bu ürün henüz kilitli.')
    check(i.season == null || i.season === season(t), 'Mevsim sona erdi.')
  }
  if (op !== 'undo') delete f.undo
  if (['plow', 'seed', 'harvest', 'buy'].includes(op)) {
    check(Array.isArray(a.cells) && a.cells.length <= 4096)
    check(op === 'buy' || op === 'seed' || !id)
    if (op === 'buy' || op === 'seed') unlock()
    const { valid, free, cost } = validCells(f, a, t, c),
      b = new Board(f.size, f.pieces, c)
    check(valid.length, 'Uygun kare yok.')
    if (a.quoted !== undefined)
      check(a.quoted === cost, 'Maliyet değişti. Çiftliğini yenileyip tekrar dene.')
    check(op !== 'buy' || ['fence', 'road'].includes(i.cat) || valid.length === 1)
    if (op === 'harvest')
      check(used(f) + valid.length <= f.capacity, 'Depoda yer aç veya daha az kare seç.')
    spend(cost, !!i?.premium)
    f.free -= free
    let xp = 0
    for (const { x, y, dir } of valid) {
      const p = b.get(x, y)!
      if (op === 'plow') {
        if (p) {
          delete p.planted
          delete p.crop
          delete p.end
          delete p.wilt
          delete p.start
          delete p.used
        } else f.pieces.push({ uid: ++f.seq, id: 'plot', x, y })
        count(f, 'plow')
        xp++
      } else if (op === 'seed') {
        p.crop = id
        p.planted = true
        p.start = t
        p.end = t + (id === 's0' && !f.stats.first ? 6000 : i.minutes * 60000)
        p.wilt = p.end + i.wilt * 60000
        if (id === 's0') {
          count(f, 'berry')
          f.stats.first = 1
        }
        xp += i.plant
      } else if (op === 'harvest') {
        const k = p.crop || p.id,
          item = c[k]
        add(k)
        f.gold += cut(item.sale)
        xp += item.xp
        if (p.crop) {
          if (winterHoliday(t)) count(f, 'newyear')
          if (p.crop === 's0' && p.planted) count(f, 'ownberry')
          if (rules.challenge && t < rules.challenge.until) count(f, 'event')
          for (const key of ['harvest', 'daily', 'weekly', 'season']) count(f, key)
          delete p.planted
          delete p.crop
          delete p.start
          delete p.wilt
          delete p.end
          p.used = true
        } else if (item.cat === 'tree') {
          p.start = t
          p.end = t + item.minutes * 60000
        } else {
          delete p.start
          delete p.end
          count(f, 'animal')
        }
      } else {
        const obj: Piece = { uid: ++f.seq, id, x, y, dir, paid: i.premium ? 0 : i.price }
        if (i.minutes) {
          obj.start = t
          obj.end = t + i.minutes * 60000
        }
        f.pieces.push(obj)
        discover(id)
        count(f, 'bought.' + id)
        if (id === 'a0') count(f, 'hen')
        if (id === 't0') count(f, 'apple')
        if (i.cat === 'tree' || i.cat === 'fence' || i.cat === 'factory') count(f, i.cat)
        if (['tool', 'special', 'decor'].includes(i.cat)) count(f, 'decor')
        if (['building', 'factory'].includes(i.cat)) xp += i.xp
      }
    }
    points = valid
    earn(f, xp)
    message =
      valid.length +
      ' ' +
      (
        {
          plow: 'kare sürüldü',
          seed: 'tohum ekildi',
          buy: 'nesne yerleştirildi',
          harvest: 'ürün depoya gitti',
        } as Record<string, string>
      )[op]
  } else if (op === 'sell') {
    check(value(c, id) > 0)
    remove(id, qty)
    f.gold += value(c, id) * qty
    message = 'Satış tamamlandı'
  } else if (op === 'order') {
    const r = orders(f, c, t).find((v) => v.id === id)
    check(r)
    remove(id, r.qty)
    f.gold += r.gold
    earn(f, r.xp)
    f.orders++
    message = 'Sipariş teslim edildi'
  } else if (op === 'expand') {
    unlock()
    check(i.cat === 'land' && i.w === sizes[sizes.indexOf(f.size) + 1])
    spend(i.price)
    f.size = i.w
    message = 'Arazi genişledi'
  } else if (op === 'capacity') {
    check(f.capacity < 4000)
    spend(economy.upgrade + (f.capacity - 80) * 3)
    f.capacity += economy.capacityStep
    message = 'Depo genişledi'
  } else if (op === 'feed') {
    check(o && m?.cat === 'animal' && !o.end)
    const rich = !!f.stock.food
    if (rich) remove('food', 1)
    else spend(economy.feed)
    o.start = t
    o.end = t + m.minutes * (rich ? 30000 : 60000)
    message = 'Yem verildi'
  } else if (op === 'rush') {
    check(o?.end && o.end > t)
    spend(economy.speed, true)
    o.end = t
    message = 'Ürünün hazır'
  } else if (op === 'queue' || op === 'take' || op === 'upgrade') {
    check(o && m?.cat === 'factory')
    const q = (o.queue ??= [])
    if (op === 'queue') {
      const r = recipes.find((v) => v.shop === o.id && v.id === a.recipe)
      check(r)
      check(q.length < economy.queue + (o.upgrade || 0), 'Kuyruk dolu.')
      spend(r.cost)
      for (const [k, n] of Object.entries(r.inputs)) remove(k, n)
      const at = Math.max(t, q.at(-1)?.end || 0)
      q.push({ item: r.id, at, end: at + r.minutes * 60000 })
      message = 'Sıraya alındı'
    } else if (op === 'take') {
      check(q.length && q[0].end <= t, 'Üretim henüz bitmedi.')
      add(q.shift()!.item)
      earn(f, 15)
      count(f, 'production')
      count(f, 'made')
      message = 'Ürün depoya gitti'
    } else {
      check((o.upgrade || 0) < 6)
      spend(250 * ((o.upgrade || 0) + 1))
      o.upgrade = (o.upgrade || 0) + 1
      message = 'Bir sıra daha açıldı'
    }
  } else if (op === 'group') {
    check(Array.isArray(a.uids) && a.uids.length > 0 && a.uids.length <= 4096)
    const ids = new Set(a.uids),
      group = f.pieces.filter((p) => ids.has(p.uid)),
      shift = a.cells?.[0]
    check(group.length === ids.size && shift && Number.isInteger(shift.x) && Number.isInteger(shift.y))
    const b = new Board(
      f.size,
      f.pieces.filter((p) => !ids.has(p.uid)),
      c,
    )
    const moved = group.map((p) => ({ ...p, x: p.x + shift.x, y: p.y + shift.y }))
    for (const p of moved) {
      check(b.fits(p), 'Taşınan alanda engel var.')
      b.put(p)
    }
    f.undo = group
    f.pieces = f.pieces.filter((p) => !ids.has(p.uid)).concat(moved)
    message = 'Grup taşındı'
  } else if (op === 'move' || op === 'restore' || op === 'rotate') {
    const v = op === 'restore' ? f.stored.find((e) => e.uid === a.uid) : o
    check(v)
    const p = op === 'rotate' ? { x: v.x, y: v.y, dir: v.dir ? 0 : 1 } : a.cells?.[0]
    check(
      p && (op !== 'rotate' || c[v.id]?.rotate) && canMove(f, v, p.x, p.y, p.dir ?? v.dir ?? 0, c),
      'Burada yeterli alan yok.',
    )
    if (op === 'restore') {
      f.stored.splice(f.stored.indexOf(v), 1)
      if (v.since !== undefined && v.start !== undefined && v.end !== undefined) {
        v.start += t - v.since
        v.end += t - v.since
      }
      delete v.since
      f.pieces.push(v)
    } else f.undo = [{ ...v }]
    v.x = p.x
    v.y = p.y
    v.dir = p.dir ?? v.dir ?? 0
    message = 'Yerleştirildi'
  } else if (op === 'store' || op === 'clear' || op === 'resell') {
    check(Array.isArray(a.uids) && a.uids.length > 0 && a.uids.length <= 4096)
    const ids = new Set(a.uids),
      found = f.pieces.filter((p) => ids.has(p.uid))
    check(found.length === ids.size)
    check(!found.some((p) => p.queue?.length), 'Önce üretim kuyruğunu boşalt.')
    if (op === 'clear')
      check(
        found.every((v) => v.id === 'plot' && (!v.crop || status(v, t) === 'Soldu')),
        'Yalnızca boş veya solmuş tarlalar temizlenir.',
      )
    else check(!found.some((v) => v.id === 'plot'), 'Tarlayı depolayamazsın.')
    if (op === 'store') {
      check(used(f) + found.length <= f.capacity, 'Depoda yer yok.')
      f.stored.push(...found.map((p) => ({ ...p, since: t })))
    }
    if (op === 'resell') f.gold += found.reduce((s, p) => s + Math.floor((p.paid || 0) / 2), 0)
    else f.undo = found
    f.pieces = f.pieces.filter((p) => !ids.has(p.uid))
    message = op === 'store' ? 'Depoya kaldırıldı' : op === 'clear' ? 'Arazi temizlendi' : 'Satıldı'
  } else if (op === 'undo') {
    check(f.undo?.length)
    const ids = new Set(f.undo.map((v) => v.uid))
    f.pieces = f.pieces.filter((v) => !ids.has(v.uid)).concat(f.undo)
    f.stored = f.stored.filter((v) => !ids.has(v.uid))
    delete f.undo
    message = 'Geri alındı'
  } else if (op === 'claim') {
    const goal = goals(f, c, t, rules).find((v) => v.id === id)
    check(goal && goal.n >= goal.max && !f.claimed.includes(id), 'Bu ödül alınamıyor.')
    f.claimed.push(id)
    earn(f, goal.xp)
    f.gold += goal.gold
    f.gems += goal.gems
    if (goal.prize) storeGift(f, goal.prize)
    message = 'Görev ödülün hazır'
  } else if (op === 'daily') {
    check(f.last !== day(t), 'Bugünkü hediyen alındı.')
    let d = nextDay(f, t)
    f.streak = f.last === day(t - 86400000) ? f.streak + 1 : 1
    f.last = day(t)
    if (d === 0) f.gold += 75
    if (d === 1) f.free += 12
    if (d === 2) earn(f, 40)
    if (d === 3) f.gold += 150
    if (d === 4) storeGift(f, 'd26')
    if (d === 5) f.gems += 3
    if (d === 6) {
      f.gold += 250
      storeGift(f, 'd49')
    }
    if (!(f.streak % 30)) storeGift(f, 'd28')
    message = dailyPrizes[d]
  } else if (op === 'tutorial') {
    f.tutorial = 1
    message = 'İyi oyunlar!'
  } else throw new Error('Bilinmeyen işlem.')
  check(f.gold >= 0 && Number.isSafeInteger(f.gold))
  return { message, delta: f.gold - old, xp: f.xp - prev, points: points.slice(0, 24) }
}

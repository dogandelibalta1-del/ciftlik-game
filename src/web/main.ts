import {
  catalog,
  base,
  progress,
  economy,
  goods,
  sizes,
  recipes,
  labels,
  day,
  season,
  seasonNames,
} from '../game/catalog.ts'
import type { Catalog, Rules, Category } from '../game/catalog.ts'
import {
  apply,
  start,
  refresh,
  goals,
  orders,
  validCells,
  canMove,
  value,
  level,
  used,
  status,
  dailyPrizes,
  nextDay,
  ready,
} from '../game/farm.ts'
import type { Action, Farm, Cell } from '../game/farm.ts'
import { Board, iso, line, fenceLine, edge, dimensions } from '../game/space.ts'
import type { Point, Piece } from '../game/space.ts'
import { Scene } from './scene.ts'
import { controls } from './input.ts'
import { icon, sheet, stamp, shape } from './assets.ts'
import { audio, sound, animalCall } from './sound.ts'
import { management } from './management.ts'
declare const __SITES__: boolean
const el = (s: string) => document.getElementById(s)!
// Start the authenticated read and atlas downloads before creating the grass texture.
const opening = api('state')
for (const name of ['village', 'ui', 'life', 'garden', 'crop', 'grove', 'produce', 'orchard']) sheet(name)
const field = el('field') as HTMLCanvasElement,
  scene = new Scene(field)
const escape = (s: unknown) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const n = (v: number) => v.toLocaleString('tr-TR')
const abbreviated = (v: number) =>
  v > 9999 && innerWidth < 560
    ? Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
    : n(v)
const button = (cmd: string, label: string, css = '', off = false) =>
  '<button class="' +
  css +
  '" data-do="' +
  escape(cmd) +
  '" ' +
  (off ? 'disabled' : '') +
  '>' +
  label +
  '</button>'
const good = (k: string, label: string, off = false) => button(k, label, 'good', off)
const row = (art: string, label: string, note: string, buttons = '') =>
  '<div class="row">' +
  (art ? icon(art, 48) : '') +
  '<div class="flex"><b>' +
  label +
  '</b><small>' +
  note +
  '</small></div>' +
  buttons +
  '</div>'
const wrap = (s: string) => '<div class="wrap">' + s + '</div>'
const tabs = (o: Record<string, string>, prefix: string, active: string) =>
  '<div class="tabs">' +
  Object.entries(o)
    .map(([k, label]) => button(prefix + ':' + k, label, k === active ? 'on' : ''))
    .join('') +
  '</div>'
const fmt = (mins: number) =>
  mins >= 60 ? Math.floor(mins / 60) + ' sa' + (mins % 60 ? ' ' + (mins % 60) + ' dk' : '') : mins + ' dk'
let anchor = Date.now(),
  time = performance.now()
const now = () => Math.round(anchor + performance.now() - time)
scene.clock = now
const left = (t: number) => {
  let s = Math.max(0, Math.ceil((t - now()) / 1000))
  return s >= 3600
    ? Math.floor(s / 3600) + ' sa ' + Math.floor((s % 3600) / 60) + ' dk'
    : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}
const remaining = (t?: number) => (t ? '<span data-time="' + t + '">' + left(t) + '</span>' : '')
const coin = (v: number) => icon('ui1', 22) + n(v)
const localKey = 'yonca-local-1'
let f: Farm,
  c: Catalog = base,
  rules: Rules = {},
  user: any = {},
  rev = 0,
  guest = false,
  manager = false,
  dev = false,
  mail = false,
  busy = false,
  visit: any = null
let panel = '',
  mode = '',
  chosen = '',
  target = 0,
  dir = 0,
  rect = false,
  cells: Cell[] = [],
  selected: number[] = [],
  step = 0
let quote: number | undefined
let toastTimer = 0
function notice(s: string) {
  if (!s) return
  const node = el('toast')
  node.textContent = s
  node.hidden = false
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (node.hidden = true), 2900)
}
function modal(title: string, html: string, id: string, big = false, keep = false) {
  const prev = keep ? el('body').scrollTop : 0
  panel = id
  el('panel').hidden = false
  el('shade').hidden = false
  el('hint').hidden = true
  el('panel').className = big ? 'big' : ''
  el('head').innerHTML = '<span>' + title + '</span>' + button('close', '×', 'red')
  el('body').innerHTML = html
  el('body').scrollTop = prev
  el('body').querySelector('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function close() {
  panel = ''
  el('panel').hidden = el('shade').hidden = true
  el('body').innerHTML = ''
}
function ask(title: string, text: string, cmd: string) {
  modal(
    title,
    '<p>' + text + '</p>' + wrap(button('close', 'Vazgeç') + button(cmd, 'Onayla', 'red')),
    'confirm',
  )
}
async function api(path: string, data: any = {}) {
  const r = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(13000),
  })
  if (!r.headers.get('content-type')?.includes('application/json'))
    throw Error('Sunucudan yanıt alınamadı.')
  const v: any = await r.json()
  if (!r.ok) throw Object.assign(new Error(v.error), { status: r.status })
  anchor = v.now
  time = performance.now()
  return v
}
const state = () => ({ f, c, rules, user, manager, dev })
function map() {
  const show = visit || f
  scene.set(show.size, show.pieces, c, rules)
}
function offline() {
  el('connection').hidden = false
  el('connection').innerHTML = 'Bağlantı kesildi ' + button('sync', 'Tekrar dene')
}
function pendingKey() {
  return 'yonca-retry-' + user.id
}
function local() {
  guest = true
  manager = dev = mail = false
  visit = null
  rules = {}
  c = base
  user = { name: 'Misafir', farm: 'Yonca Vadisi', avatar: 0, id: 'local' }
  f = JSON.parse(localStorage.getItem(localKey) || 'null') || start(now())
  refresh(f, now())
  localStorage.setItem(localKey, JSON.stringify(f))
}
async function sync(force = false, initial?: Promise<any>) {
  if (busy) return
  try {
    if (guest && !force) {
      anchor = Date.now()
      time = performance.now()
      el('connection').hidden = true
      return
    }
    const s = await (initial ?? api('state'))
    if (busy || (!guest && s.user.id === user.id && s.rev < rev)) return
    if (user.id && user.id !== s.user.id) {
      visit = null
      close()
      mode = ''
    }
    guest = false
    user = s.user
    rev = s.rev
    f = s.farm
    rules = s.rules
    c = catalog(rules)
    manager = s.manager
    dev = s.dev
    mail = s.mail
    el('connection').hidden = true
    const retry = localStorage.getItem(pendingKey())
    if (retry) {
      const r = JSON.parse(retry)
      await act(r.payload, r.path, true)
    }
  } catch (e: any) {
    if (e.status === 401 && !__SITES__) {
      local()
      mode = ''
      close()
    } else {
      offline()
      if (!f) {
        el('splash').hidden = true
        return
      }
    }
  }
  map()
  hud()
  preview()
  el('splash').hidden = true
}
async function act(a: Action | any, path = 'act', retry = false) {
  if (busy || (visit && path !== 'social')) return false
  if (!guest && !retry && localStorage.getItem(pendingKey())) {
    offline()
    return false
  }
  const before = level(f),
    prev = f.xp
  const payload = retry ? a : { ...a, rev, nonce: crypto.randomUUID() }
  busy = true
  try {
    let result: any
    if (guest) {
      if (path !== 'act') throw Error('Önce hesabına giriş yap.')
      const copy = structuredClone(f)
      result = apply(copy, a, now(), c, rules)
      localStorage.setItem(localKey, JSON.stringify(copy))
      f = copy
    } else {
      localStorage.setItem(pendingKey(), JSON.stringify(payloadWrap(path, payload)))
      result = await api(path, payload)
      rev = result.rev
      f = result.farm
      localStorage.removeItem(pendingKey())
    }
    map()
    hud()
    sound(level(f) > before ? 'level' : a.op)
    notice(
      result.message +
        (result.delta ? '  ' + (result.delta > 0 ? '+' : '') + result.delta + ' altın' : '') +
        (f.xp > prev ? '  +' + (f.xp - prev) + ' XP' : ''),
    )
    const pts = result.points || []
    for (const [j, p] of pts.slice(0, 10).entries()) {
      const at = iso(p.x + 0.5, p.y + 0.5)
      if (scene.fx.length >= 24) scene.fx.shift()
      scene.fx.push({
        ...at,
        op: a.op,
        t: now() + j * 20,
        label: j
          ? ''
          : (result.delta > 0 ? '+' + result.delta + ' altın  ' : '') +
            (result.xp ? '+' + result.xp + ' XP' : ''),
      })
    }
    if (level(f) > before)
      setTimeout(
        () =>
          modal(
            'Seviye atladın!',
            '<div class="center">' +
              icon('ui14', 108) +
              '<h2>Seviye ' +
              level(f) +
              '</h2><p>+' +
              Array.from({ length: level(f) - before }, (_, i) => 40 + (i + before + 1) * 5).reduce(
                (s, v) => s + v,
                0,
              ) +
              ' altın · +' +
              (Math.floor(level(f) / 5) - Math.floor(before / 5)) +
              ' elmas</p><p>' +
              Object.values(c)
                .filter((i) => i.level > before && i.level <= level(f))
                .map((i) => escape(i.name))
                .join(' · ') +
              '</p>' +
              good('close', 'Devam et') +
              '</div>',
            'level',
          ),
        300,
      )
    return true
  } catch (e: any) {
    if (!guest) {
      if (e.status && e.status < 500 && e.status !== 429) {
        localStorage.removeItem(pendingKey())
        if (e.status === 409 || e.status === 401 || a.quoted !== undefined)
          setTimeout(() => sync(true), 100)
      } else offline()
    }
    notice(e.message)
    return false
  } finally {
    busy = false
  }
}
function payloadWrap(path: string, payload: any) {
  return { path, payload }
}
function tutorial() {
  if (f.tutorial || mode || visit) {
    el('coach').innerHTML = ''
    return
  }
  const list = [
    ['Yonca Vadisi’ne hoş geldin!', 'Birlikte ilk çileğini yetiştirelim.', 'Başla', 'lesson:1'],
    ['Boş bir kare seç', 'Çapayı kullan, ardından işlemi onayla.', 'Toprak sür', 'tool:plow'],
    ['Sürdüğün toprağa çilek ek', 'İlk çileğin sadece 6 saniyede yetişir.', 'Çilek ek', 'seed:s0'],
    ['Çilekleri sepete al', 'Kendi ektiğin çileği seçip hasat et.', 'Hasat et', 'tool:harvest'],
    ['Marketten bir tavuk al', 'Bir tavuk 15 dakikada yumurta verir.', 'Marketi aç', 'shop:animal'],
    ['Bahçene renk kat', 'Bir çiçek seç ve boş bir kareye dik.', 'Süsleri gör', 'shop:decor'],
    [
      'Çiftliğine kendi düzenini ver',
      'Bir nesne seçip taşıyabilir veya depolayabilirsin.',
      'Düzenle',
      'finish',
    ],
  ]
  step = f.stats.decor
    ? 6
    : f.stats.hen
      ? 5
      : f.stats.ownberry
        ? 4
        : f.stats.berry
          ? 3
          : f.stats.plow
            ? 2
            : Math.min(1, step)
  const [title, hint, label, cmd] = list[step]
  el('coach').innerHTML =
    icon('ui0', 45) +
    '<div>' +
    title +
    '<small>' +
    hint +
    '</small></div>' +
    good(cmd, label) +
    button('skip', 'Atla', 'skip')
}
const actions = [
  ['shop:seed', 5, 'Market'],
  ['tool:plow', 6, 'Çapa'],
  ['shop:seed:tool', 7, 'Ekim'],
  ['tool:harvest', 8, 'Hasat'],
  ['stock', 9, 'Depo'],
  ['quests', 10, 'Görevler'],
  ['social', 11, 'Komşular'],
  ['tool:edit', 12, 'Düzenle'],
] as const
function hud() {
  if (!f) return
  const p = progress(f.xp),
    lv = p.level
  const news = f.last !== day(now()) || !!rules.news || !!f.gifts.length
  const top = el('top')
  top.innerHTML =
    '<button id="profile" data-do="profile"><div class="portrait">' +
    icon(user.avatar ? 'life' + (user.avatar - 1) : 'ui0', 59) +
    '</div><span class="lv">' +
    lv +
    '</span><div class="profile-copy"><strong>' +
    escape(user.farm) +
    '</strong><span class="track"><i style="width:' +
    (lv === 100 ? 100 : (p.into * 100) / p.need) +
    '%"></i><b>' +
    (lv === 100 ? 'Usta' : n(p.into) + ' / ' + n(p.need) + ' XP') +
    '</b></span></div></button><div class="money">' +
    icon('ui1', 48) +
    abbreviated(f.gold) +
    '</div><div class="money gem">' +
    icon('ui2', 43) +
    abbreviated(f.gems) +
    '</div><div class="push"></div>' +
    button('news', icon('ui3', 36) + (news ? '<i class="dot"></i>' : ''), 'round') +
    button('settings', icon('ui4', 37), 'round')
  top
    .querySelectorAll('.round')
    .forEach((b, i) => b.setAttribute('aria-label', i ? 'Ayarlar' : 'Bildirimler'))
  el('center').innerHTML = icon('ui13', 30)
  el('side').innerHTML = visit
    ? ''
    : button('orders', icon('ui14', 56) + '<span>Siparişler</span>') +
      button(
        'daily',
        icon('produce24', 55) +
          '<span>Günlük</span>' +
          (f.last !== day(now()) ? '<i class="dot"></i>' : ''),
      )
  const prize = goals(f, c, now(), rules).some((g) => g.n >= g.max && !f.claimed.includes(g.id))
  el('dock').innerHTML = visit
    ? ''
    : actions
        .map(([k, a, label]) =>
          button(
            k,
            icon('ui' + a, 49) + label + (prize && k === 'quests' ? '<i class="dot"></i>' : ''),
            k === 'tool:' + mode || (mode === 'seed' && a === 7) ? 'on' : '',
          ),
        )
        .join('')
  tutorial()
  if (visit)
    el('action').innerHTML =
      '<b>' +
      escape(visit.profile.farm) +
      '</b>' +
      (!visit.liked ? button('tie:like:' + visit.profile.id, 'Beğen') : '') +
      (visit.friend
        ? button('tie:water:' + visit.profile.id, 'Sula') +
          button('tie:gift:' + visit.profile.id, 'Hediye · 15')
        : '') +
      good('return', 'Eve dön')
}
function tool(k = '', id = '', uid = 0) {
  close()
  quote = undefined
  mode = k
  chosen = id
  target = uid
  dir = 0
  cells = []
  selected = []
  scene.marks = []
  scene.gridOn = !!k
  field.style.cursor = mode ? 'crosshair' : 'grab'
  hud()
  preview()
}
function preview() {
  if (!f || visit) return
  const ui = el('action')
  scene.marks = []
  if (!mode) {
    ui.innerHTML = ''
    return
  }
  const cancel = button('cancel', 'İptal', 'red')
  const single = mode === 'move' || mode === 'restore'
  const obj = (mode === 'restore' ? f.stored : f.pieces).find((v) => v.uid === target)
  if (mode === 'edit' || mode === 'group') {
    const ids = new Set(selected),
      group = f.pieces.filter((v) => ids.has(v.uid))
    if (mode === 'group') {
      const shift = cells[0],
        b = new Board(
          f.size,
          f.pieces.filter((p) => !ids.has(p.uid)),
          c,
        )
      scene.marks = group.map((p) => {
        const o = { ...p, x: p.x + (shift?.x || 0), y: p.y + (shift?.y || 0) }
        return { o, ok: b.fits(o), ghost: true }
      })
      ui.innerHTML =
        'Grubun sol üst karesini seç ' +
        good('commit', 'Taşı', !shift || !scene.marks.every((k) => k.ok)) +
        cancel
      return
    }
    const plots = group.every((v) => v.id === 'plot'),
      objects = group.every((v) => v.id !== 'plot')
    scene.marks = group.map((o) => ({ o, ok: true }))
    ui.innerHTML =
      (selected.length
        ? selected.length +
          ' seçili ' +
          button('group', 'Taşı') +
          (plots
            ? button('clear', 'Temizle')
            : objects
              ? button('store', 'Depola') + button('resell', 'Sat')
              : '')
        : 'Nesne seç veya alan çiz') +
      (f.undo ? button('undo', 'Geri al') : '') +
      button('cancel', 'Bitti', 'good')
    return
  }
  if (single) {
    if (!obj) {
      tool()
      return
    }
    const at = cells.at(-1),
      ok = !!at && !!canMove(f, obj, at.x, at.y, obj.dir || 0, c)
    if (at) scene.marks = [{ o: { ...obj, x: at.x, y: at.y }, ok, ghost: true }]
    ui.innerHTML = (ok ? 'Yer uygun' : 'Boş yer seç') + good('commit', 'Yerleştir', !ok) + cancel
    return
  }
  const item = c[chosen],
    a = { op: mode, id: chosen, cells }
  const { cost, valid, free } = validCells(f, a, now(), c)
  quote = cost
  const approved = new Set(valid.map((v) => edge(v.x, v.y, v.dir)))
  scene.marks = cells.map((p) => ({
    o: { uid: 0, id: mode === 'buy' ? chosen : 'plot', ...p },
    ok: approved.has(edge(p.x, p.y, p.dir)),
    ghost: mode === 'buy',
  }))
  const label =
    mode === 'plow'
      ? 'Toprak sür'
      : mode === 'harvest'
        ? 'Hasat et'
        : mode === 'seed'
          ? 'Ek'
          : 'Yerleştir'
  const bulk = mode !== 'buy' || item.cat === 'road'
  ui.innerHTML =
    (item ? icon(item.art, 34) + escape(item.name) : '') +
    (cells.length
      ? ' ' +
        valid.length +
        (item?.cat === 'fence' ? ' parça' : ' kare') +
        (cost ? ' · ' + icon(item?.premium ? 'ui2' : 'ui1', 22) + n(cost) : '') +
        (free ? ' · ' + free + ' ücretsiz' : '')
      : item?.cat === 'fence'
        ? 'Köşeler boyunca sürükle'
        : bulk
          ? 'Dokun veya sürükle'
          : 'Yer seç') +
    (bulk ? button('rect', rect ? 'Dikdörtgen' : 'Fırça', rect ? 'on' : '') : '') +
    (item?.rotate ? button('turn', 'Çevir') : '') +
    good('commit', label, !valid.length || cost > (item?.premium ? f.gems : f.gold)) +
    cancel
}
let origin: Point,
  last: Point,
  stroke = new Map<string, Cell>()
const square = (p: Point) => ({ x: Math.floor(p.x), y: Math.floor(p.y) })
const corner = (p: Point) => ({ x: Math.round(p.x), y: Math.round(p.y) })
function paint(p: Point, s: Point, drag: boolean) {
  if (!f || !mode || visit) return
  const q = square(p),
    i = c[chosen]
  if (mode === 'edit') {
    if (!drag) {
      const o = scene.hit(s.x, s.y)
      if (o) inspect(o)
      else {
        selected = []
        preview()
      }
      return
    }
    const set = new Set<number>()
    for (const v of line(square(origin), q, true)) {
      const o = scene.b.get(v.x, v.y)
      if (o) set.add(o.uid)
      for (const [x, y, d] of [
        [v.x, v.y, 0],
        [v.x, v.y, 1],
        [v.x + 1, v.y, 1],
        [v.x, v.y + 1, 0],
      ]) {
        const r = scene.b.edges.get(edge(x, y, d))
        if (r) set.add(r.uid)
      }
    }
    selected = [...set]
  } else if (mode === 'group') {
    const ids = new Set(selected),
      group = f.pieces.filter((v) => ids.has(v.uid))
    cells = [{ x: q.x - Math.min(...group.map((v) => v.x)), y: q.y - Math.min(...group.map((v) => v.y)) }]
  } else if (
    mode === 'move' ||
    mode === 'restore' ||
    (mode === 'buy' && !['fence', 'road'].includes(i?.cat))
  ) {
    cells = [q]
  } else if (i?.cat === 'fence') {
    const a = corner(origin),
      b = corner(p)
    cells = drag ? fenceLine(a, b) : [{ ...a, dir }]
  } else if (rect) cells = line(square(origin), q, true)
  else {
    for (const v of line(square(last), q)) stroke.set(edge(v.x, v.y), v)
    cells = [...stroke.values()]
  }
  last = p
  preview()
}
function label(o: Piece) {
  const k = o.crop || o.id
  return k === 'plot' ? 'Tarla' : escape(c[k].name)
}
function desc(o: Piece) {
  let s = status(o, now())
  if (c[o.id]?.cat === 'animal')
    s = !o.end ? 'Yem bekliyor' : ready(o, now()) ? c[o.id].product + ' hazır' : 'Üretiyor'
  if (c[o.id]?.cat === 'tree' && s === 'Hazır') s = 'Meyve hazır'
  return s
}
controls(
  scene,
  () => !!mode && !visit,
  (p, s) => {
    el('hint').hidden = true
    origin = last = p
    stroke.clear()
  },
  paint,
  (p, s, drag) => {
    if (!f) return
    if (mode) paint(p, s, drag)
    else if (!visit) {
      const o = scene.hit(s.x, s.y)
      if (o) inspect(o)
      else if (p.x >= 0 && p.y >= 0 && p.x < f.size && p.y < f.size) {
        tool('plow')
        cells = [square(p)]
        preview()
      }
    }
  },
  () => {
    cells = []
    preview()
  },
  (s) => {
    const tip = el('hint'),
      o = scene.hit(s.x, s.y)
    tip.hidden = !!mode || !o || !!panel
    if (!tip.hidden && o) {
      tip.innerHTML =
        label(o) +
        ' · ' +
        escape(desc(o)) +
        ' ' +
        (!ready(o, now()) ? remaining(o.queue?.[0]?.end || o.end) : '')
      tip.style.left = Math.min(innerWidth - 220, s.x + 13) + 'px'
      tip.style.top = Math.max(6, s.y - 47) + 'px'
    }
  },
)
field.onpointerleave = () => (el('hint').hidden = true)

async function commit() {
  const a: Action = {
    op: mode,
    id: chosen,
    cells,
    uid: target,
    quoted: quote,
    uids: mode === 'group' ? selected : undefined,
  }
  if (await act(a)) {
    if (mode === 'group') {
      tool('edit')
      return
    }
    if (
      ['harvest', 'seed', 'plow', 'move', 'restore'].includes(mode) ||
      !['road', 'fence'].includes(c[chosen]?.cat)
    )
      tool()
    else {
      cells = []
      preview()
    }
  }
}
function inspect(o: Piece, keep = false) {
  target = o.uid
  const item = c[o.id],
    product = c[o.crop || o.id],
    plot = o.id === 'plot',
    s = desc(o),
    done = ready(o, now())
  if (!keep && item?.cat === 'animal') animalCall(o.id)
  const title = label(o)
  let html = row(
    product?.art || 'ui6',
    escape(s || title),
    (!done ? remaining(o.queue?.[0]?.end || o.end) : '') +
      (product?.sale ? ' · Toplam ' + product.sale + ' altın' : ''),
    '',
  )
  if (!o.queue && done) html += good('collect:' + o.uid, 'Hasat et')
  if (plot && !o.crop && !o.used) html += good('shop:seed', 'Tohum seç')
  if (plot && (o.used || s === 'Soldu')) html += good('replow:' + o.uid, 'Toprak sür · 1')
  if (item?.cat === 'animal' && !o.end)
    html += good('feed:' + o.uid, f.stock.food ? 'Yem ver · 1 yem' : 'Yem ver · 3 altın')
  if (o.end && o.end > now()) html += button('rush:' + o.uid, icon('ui2', 22) + '1 · Hızlandır')
  if (o.id === 'market') html += good('orders', 'Siparişler')
  if (o.id === 'home') html += good('profile', 'Profilim')
  if (o.id === 'storage') html += good('stock', 'Depo')
  if (item?.cat === 'factory') {
    const queue = o.queue || [],
      cap = economy.queue + (o.upgrade || 0)
    html += '<h3>Üretim sırası · ' + queue.length + ' / ' + cap + '</h3>'
    html += queue
      .map((v, j) =>
        row(
          goods(c, v.item).art,
          escape(goods(c, v.item).name),
          remaining(v.end),
          !j && done ? good('take:' + o.uid, 'Al') : '',
        ),
      )
      .join('')
    html += recipes
      .filter((r) => r.shop === o.id)
      .map((r) => {
        const ingredients = Object.entries(r.inputs)
          .map(([k, v]) => v + ' ' + escape(goods(c, k).name) + ' (' + (f.stock[k] || 0) + ')')
          .join(' + ')
        return row(
          goods(c, r.id).art,
          r.name,
          ingredients + '<br>' + fmt(r.minutes) + ' · ' + r.cost + ' altın · Satış ' + r.sale,
          good(
            'queue:' + o.uid + ':' + r.id,
            'Üret',
            queue.length >= cap || !Object.entries(r.inputs).every(([k, v]) => f.stock[k] >= v),
          ),
        )
      })
      .join('')
    if (cap < 8) html += button('upgrade:' + o.uid, 'Sırayı genişlet · ' + 250 * (cap - 1) + ' altın')
  }
  html += wrap(
    button('move:' + o.uid, 'Taşı') +
      (item?.rotate ? button('rotate:' + o.uid, 'Çevir') : '') +
      (plot
        ? !o.crop || s === 'Soldu'
          ? button('clear:' + o.uid, 'Temizle')
          : ''
        : button('store:' + o.uid, 'Depola') +
          button('resell:' + o.uid, 'Sat · ' + Math.floor((o.paid || 0) / 2), 'red')) +
      (f.undo ? button('undo', 'Geri al') : ''),
  )
  modal(title, html, 'inspect', false, keep)
}
let marketCat: Category = 'seed',
  search = '',
  sort = 'level',
  openOnly = false
function shop(k: Category) {
  marketCat = k
  search = ''
  modal(
    'Köy marketi',
    tabs(labels, 'shop', k) +
      wrap(
        '<input id="query" type="search" placeholder="Ürün ara" aria-label="Ürün ara" class="flex"><select id="sort" aria-label="Sırala"><option value="level">Seviye</option><option value="price">Fiyat</option><option value="minutes">Süre</option><option value="profit">Kazanç</option></select>' +
          button('filter', 'Açıklar', openOnly ? 'on' : '').replace('class=', 'id="filter" class='),
      ) +
      '<div id="items" class="cards"></div>',
    'shop',
    true,
  )
  ;(el('sort') as unknown as HTMLSelectElement).value = sort
  el('query').oninput = (e) => {
    search = (e.target as HTMLInputElement).value
    shopCards()
  }
  el('sort').onchange = (e) => {
    sort = (e.target as unknown as HTMLSelectElement).value
    shopCards()
  }
  shopCards()
}
function shopCards() {
  const list = Object.values(c).filter(
    (i) =>
      (search
        ? i.name.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr'))
        : i.cat === marketCat) &&
      (!openOnly || level(f) >= i.level) &&
      (i.season == null || season(now()) === i.season),
  )
  list.sort((a, b) =>
    sort === 'profit'
      ? b.sale - b.price - a.sale + a.price
      : sort === 'price'
        ? a.price - b.price
        : sort === 'minutes'
          ? a.minutes - b.minutes
          : a.level - b.level,
  )
  el('items').innerHTML =
    list
      .map((i) => {
        const locked = level(f) < i.level,
          seed = i.cat === 'seed',
          land = i.cat === 'land',
          past = land && i.w <= f.size,
          prior = land && i.w !== sizes[sizes.indexOf(f.size) + 1]
        const note = seed
          ? 'Toplam ' +
            i.sale +
            ' · Net +' +
            (i.sale - i.price - economy.plow) +
            '<br>' +
            i.plant +
            ' + ' +
            i.xp +
            ' XP · ' +
            'Solma ' +
            fmt(i.wilt)
          : i.sale
            ? escape(i.product) + ' · ' + i.sale + ' altın'
            : i.cat === 'factory'
              ? recipes
                  .filter((v) => v.shop === i.id)
                  .map((v) => v.name)
                  .join(', ')
              : i.cat === 'building'
                ? 'Yapı · +' + i.xp + ' XP'
                : ''
        const cmd = (seed ? 'seed' : land ? 'expand' : 'buy') + ':' + i.id
        const card = rules.art?.[i.id]?.src
          ? '<img width="72" height="72" style="object-fit:contain" alt="" src="' +
            escape(rules.art[i.id].src) +
            '">'
          : icon(i.art, 76)
        return (
          '<div class="card ' +
          (locked ? 'locked' : '') +
          '">' +
          card +
          '<div><b>' +
          escape(i.name) +
          '</b><small>Sv. ' +
          i.level +
          ' · ' +
          (i.cat === 'fence' ? '1 kenar' : i.w + '×' + i.h) +
          (i.minutes ? ' · ' + fmt(i.minutes) : '') +
          '</small><small>' +
          note +
          '</small></div>' +
          button(
            cmd,
            past
              ? 'Açıldı'
              : locked
                ? 'Seviye ' + i.level + ' · ' + i.price
                : prior
                  ? 'Önceki arazi gerekli'
                  : (i.id === 's0' && f.free
                      ? f.free + ' ücretsiz'
                      : icon(i.premium ? 'ui2' : 'ui1', 21) + n(i.price)) +
                    ' ' +
                    (seed ? 'Ek' : land ? 'Genişlet' : 'Al'),
            'good',
            locked || past || prior,
          ) +
          '</div>'
        )
      })
      .join('') || '<p>Uygun ürün bulunamadı.</p>'
}
function stock(tab = 'all') {
  let html = tabs(
    {
      all: 'Tümü',
      seed: 'Hasat',
      animal: 'Hayvansal',
      made: 'İşlenmiş',
      building: 'Binalar',
      decor: 'Süsler',
      gift: 'Hediyeler',
      special: 'Özel',
    },
    'stock',
    tab,
  )
  html += row(
    'ui9',
    used(f) + ' / ' + f.capacity + ' yer',
    'Çilek tohumu hediyesi · ' + f.free,
    f.capacity < 4000 ? button('capacity', '+40 · ' + coin(economy.upgrade + (f.capacity - 80) * 3)) : '',
  )
  let count = 0
  for (let [id, qty] of Object.entries(f.stock)) {
    let cat = c[id]?.cat || 'made'
    if (!qty || (tab !== 'all' && tab !== (cat === 'tree' ? 'seed' : cat))) continue
    const g = goods(c, id)
    count++
    html += row(
      g.art,
      qty + ' × ' + escape(g.name),
      'Tanesi ' + value(c, id) + ' altın',
      button('sell:' + id + ':1', '1 sat') +
        (qty > 1 ? good('sell:' + id + ':' + qty, 'Tümünü sat') : ''),
    )
  }
  const stored = new Map<string, Piece[]>()
  for (const o of f.stored) {
    let cat = c[o.id].cat
    if (
      tab !== 'all' &&
      !(tab === 'gift' && !o.paid) &&
      tab !==
        (['factory', 'building'].includes(cat)
          ? 'building'
          : ['road', 'fence', 'tool'].includes(cat)
            ? 'decor'
            : cat)
    )
      continue
    let group = stored.get(o.id) || []
    group.push(o)
    stored.set(o.id, group)
  }
  for (const [id, pieces] of stored) {
    count++
    html += row(
      c[id].art,
      pieces.length + ' × ' + escape(c[id].name),
      'Yerleştirme ücretsiz',
      good('restore:' + pieces[0].uid, 'Yerleştir'),
    )
  }
  modal(
    'Depo',
    html + (!count ? '<p>Bu bölüm boş.</p>' : ''),
    'stock:' + tab,
    false,
    panel.startsWith('stock'),
  )
}
function missions(k = 'quests') {
  let html = tabs(
    { quests: 'Görevler', badges: 'Başarımlar', album: 'Koleksiyon', orders: 'Siparişler' },
    'missions',
    k,
  )
  if (k === 'quests' && rules.challenge && now() < rules.challenge.until)
    html += row(
      'produce23',
      'Hasat yarışması',
      remaining(rules.challenge.until) + ' kaldı',
      button('social:contest', 'Sıralama'),
    )
  if (k === 'album') {
    const groups = ['seed', 'tree', 'animal', 'building', 'factory', 'decor', 'tool', 'special']
    html += groups
      .map((cat) => {
        const items = Object.values(c).filter((i) => i.cat === cat),
          own = items.filter((i) => f.found.includes(i.id))
        return (
          '<h3>' +
          labels[cat as Category] +
          ' · ' +
          own.length +
          ' / ' +
          items.length +
          '</h3>' +
          wrap(
            own
              .map((i) => '<span title="' + escape(i.name) + '">' + icon(i.art, 48) + '</span>')
              .join(''),
          )
        )
      })
      .join('')
  } else if (k === 'orders') {
    html += '<p>Ürünleri köye teslim et, doğrudan satıştan %35 daha fazla kazan.</p>'
    html += orders(f, c, now())
      .map((r) => {
        const i = goods(c, r.id)
        return row(
          i.art,
          r.qty + ' × ' + escape(i.name),
          (f.stock[r.id] || 0) + ' depoda · ' + r.gold + ' altın + ' + r.xp + ' XP',
          good('order:' + r.id, 'Teslim et', !(f.stock[r.id] >= r.qty)),
        )
      })
      .join('')
  } else
    html += goals(f, c, now(), rules)
      .filter((g) => g.badge === (k === 'badges'))
      .map((g) =>
        row(
          g.badge ? 'produce23' : 'ui10',
          escape(g.name) + ' · ' + Math.min(g.n, g.max) + '/' + g.max,
          g.gold +
            ' altın + ' +
            g.xp +
            ' XP' +
            (g.gems ? ' + ' + g.gems + ' elmas' : '') +
            (g.prize ? ' + ' + c[g.prize].name : ''),
          f.claimed.includes(g.id)
            ? '<span class="stamp">Alındı</span>'
            : good('claim:' + g.id, 'Ödülü al', g.n < g.max),
        ),
      )
      .join('')
  modal(
    k === 'orders' ? 'Sipariş panosu' : 'Çiftlik defteri',
    html,
    'missions:' + k,
    false,
    panel === 'missions:' + k,
  )
}
function daily() {
  const d = f.last === day(now()) ? (f.streak - 1) % 7 : nextDay(f, now()),
    got = f.last === day(now())
  modal(
    'Günlük hediye',
    '<p>' +
      f.streak +
      ' gün üst üste · 30. günde kalp ağacı</p>' +
      dailyPrizes
        .map((p, i) =>
          row(
            ['ui1', 'ui7', 'ui14', 'ui1', 'extra1', 'ui2', 'extra24'][i],
            i + 1 + '. gün',
            p,
            i === d && !got ? good('getday', 'Al') : i < d || (i === d && got) ? 'Alındı' : '',
          ),
        )
        .join(''),
    'daily',
  )
}
function settings() {
  modal(
    'Ayarlar',
    '<p>' +
      (guest ? 'Misafir · Bu cihazda kayıtlı' : 'Çiftlik hesabına kaydediliyor') +
      '</p>' +
      ['music', 'fx']
        .map(
          (k, i) =>
            '<label class="row"><b class="flex">' +
            (i ? 'Ses efektleri' : 'Müzik') +
            '</b><input id="' +
            k +
            '" type="range" min="0" max="1" step=".05" value="' +
            audio[k as keyof typeof audio] +
            '"></label>',
        )
        .join('') +
      wrap(
        button('profile', 'Profil ve hesap') +
          button('guide', 'Nasıl oynanır?') +
          (document.fullscreenEnabled ? button('full', 'Tam ekran') : '') +
          (manager ? button('admin', 'Yönetim') : '') +
          (dev ? button('studio', 'Varlık atölyesi') : ''),
      ) +
      '<small>Yonca Vadisi · ' +
      f.size +
      ' × ' +
      f.size +
      ' · ' +
      seasonNames[season(now())] +
      '</small>',
    'settings',
  )
  for (const k of ['music', 'fx'] as const)
    el(k).oninput = (e) => {
      audio[k] = Number((e.target as HTMLInputElement).value)
      localStorage.setItem('yonca-' + k, '' + audio[k])
    }
}
function profile() {
  if (guest) {
    login('login')
    return
  }
  modal(
    'Çiftçi profili',
    '<form id="profileForm"><label>Kullanıcı adı<input name="name" maxlength="20" required value="' +
      escape(user.name) +
      '"></label><label>Çiftliğin adı<input name="farm" maxlength="26" required value="' +
      escape(user.farm) +
      '"></label><label>Profil resmi<select name="avatar">' +
      Array.from(
        { length: 12 },
        (_, j) =>
          '<option value="' +
          j +
          '" ' +
          (user.avatar === j ? 'selected' : '') +
          '>' +
          (j ? c['a' + (j - 1)].name : 'Çiftçi') +
          '</option>',
      ).join('') +
      '</select></label><button class="good">Kaydet</button></form><p class="mini">' +
      escape(user.id) +
      '</p>' +
      (__SITES__
        ? '<a target="_top" href="/signout-with-chatgpt?return_to=/">Çıkış yap</a>'
        : wrap(
            (!user.verified && mail ? button('resend', 'E-postamı doğrula') : '') +
              button('logout', 'Çıkış yap') +
              button('remove', 'Hesabı sil', 'red'),
          )),
    'profile',
  )
  ;(el('profileForm') as HTMLFormElement).onsubmit = async (e) => {
    e.preventDefault()
    await submit('profile', new FormData(e.target as HTMLFormElement))
  }
}
function login(k: string, code = '') {
  const texts: Record<string, string> = {
    login: 'Giriş yap',
    register: 'Kayıt ol',
    forgot: 'Bağlantı iste',
    reset: 'Şifreyi yenile',
    delete: 'Hesabı kalıcı olarak sil',
    verify: 'E-postamı doğrula',
  }
  const form =
    '<form id="account">' +
    (k === 'register'
      ? '<label>Kullanıcı adı<input name="name" required minlength="3" maxlength="20"></label><label>Çiftliğin adı<input name="farm" value="Yonca Vadisi" required maxlength="26"></label>'
      : '') +
    (['login', 'register', 'forgot'].includes(k)
      ? '<label>E-posta<input type="email" name="email" autocomplete="username" required></label>'
      : '') +
    (!['verify', 'forgot'].includes(k)
      ? '<label>Şifre<input type="password" name="password" required minlength="10" maxlength="128" autocomplete="' +
        (k === 'register' || k === 'reset' ? 'new' : 'current') +
        '-password"></label>'
      : '') +
    (k === 'login'
      ? '<label class="inline"><input type="checkbox" name="remember"> Beni hatırla</label>'
      : '') +
    '<button class="' +
    (k === 'delete' ? 'red' : 'good') +
    '">' +
    texts[k] +
    '</button></form>'
  modal(
    texts[k],
    (guest ? '<p>Misafir çiftliğin bu cihazda kalır. Hesabın kendi çiftliğini açar.</p>' : '') +
      form +
      (guest
        ? wrap(
            k === 'login'
              ? button('login:register', 'Kayıt ol') + button('login:forgot', 'Şifremi unuttum')
              : button('login:login', 'Giriş yap'),
          )
        : ''),
    'login',
  )
  ;(el('account') as HTMLFormElement).onsubmit = (e) => {
    e.preventDefault()
    const data = new FormData(e.target as HTMLFormElement)
    if (code) data.set('code', code)
    void submit(k, data)
  }
}
async function submit(k: string, data: FormData = new FormData()) {
  try {
    const result = await api(k, Object.fromEntries(data.entries()))
    close()
    notice(result.message || 'Kaydedildi')
    await sync(true)
    if (k === 'verify' || k === 'reset') history.replaceState(null, '', '/')
  } catch (e: any) {
    notice(e.message)
  }
}
let ordering = 'level',
  term = ''
async function people(order = 'level') {
  if (guest) {
    login('login')
    return
  }
  ordering = order
  const data = await api('directory', { sort: order, term })
  const related = (id: string) => data.ties.filter((v: any) => v.a === id || v.b === id)
  const link = (id: string) => button('visit:' + id, 'Ziyaret')
  const tie = (op: string, id: string, label: string) => button('tie:' + op + ':' + id, label)
  const challenge = rules.challenge && rules.challenge.until > now() ? rules.challenge : null
  let html = wrap(
    '<input type="search" class="flex" placeholder="Kullanıcı adı" id="term" value="' +
      escape(term) +
      '">' +
      button('search', 'Ara'),
  )
  if (!user.verified) html += '<p>Sosyal işlemler için e-postanı doğrula.</p>'
  for (const v of data.ties) {
    const id = v.a === user.id ? v.b : v.a
    if (v.kind === 'friend' || (v.kind === 'ask' && v.b === user.id) || v.kind === 'block')
      html += row(
        'ui11',
        escape(v.name),
        v.kind === 'friend' ? 'Komşun' : v.kind === 'block' ? 'Engelli' : 'Komşuluk isteği',
        v.kind === 'friend'
          ? link(id) + tie('block', id, 'Engelle')
          : v.kind === 'block'
            ? tie('unblock', id, 'Kaldır')
            : tie('accept', id, 'Kabul et') + tie('reject', id, 'Reddet'),
      )
  }
  if (challenge)
    html += row(
      'produce23',
      escape(challenge.title) + ' · Hasat yarışması',
      'Kalan süre ' + remaining(challenge.until) + ' · İlk 50 çiftlik',
      button('social:contest', 'Sıralama'),
    )
  html +=
    '<h3>' +
    (order === 'contest' ? 'Yarışma sırası · Toplanan ürün' : 'Dünya sıralaması') +
    '</h3>' +
    tabs(
      { level: 'Seviye', xp: 'XP', harvest: 'Hasat', likes: 'Beğeni', made: 'Haftalık üretim' },
      'social',
      order,
    )
  html +=
    data.users
      .map((v: any, j: number) => {
        const id = v.id,
          known = related(id).some((q: any) => ['ask', 'friend'].includes(q.kind))
        return row(
          v.avatar ? 'life' + (v.avatar - 1) : 'ui0',
          j + 1 + '. ' + escape(v.name),
          escape(v.farm) +
            ' · ' +
            v[order === 'made' ? 'production' : order === 'contest' ? 'score' : order],
          id === user.id
            ? 'Sen'
            : link(id) + (known ? '' : tie('ask', id, 'Ekle') + tie('block', id, 'Engelle')),
        )
      })
      .join('') || '<p>Oyuncu bulunamadı.</p>'
  modal('Komşular', html, 'social', true)
}
async function showVisit(id: string) {
  visit = await api('social', { op: 'visit', other: id })
  tool()
  map()
  scene.reset()
}
async function run(cmd: string) {
  const [op, k, arg] = cmd.split(':')
  if (busy || (!f && op !== 'sync')) return
  sound('click')
  switch (op) {
    case 'close':
      close()
      return
    case 'plus':
      scene.zoom(1.2)
      return
    case 'minus':
      scene.zoom(1 / 1.2)
      return
    case 'center':
      scene.reset()
      return
    case 'sync':
      await sync(true)
      return
    case 'return':
      visit = null
      map()
      tool()
      scene.reset()
      return
    case 'full':
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      return
    case 'settings':
      settings()
      return
    case 'profile':
      profile()
      return
    case 'login':
      login(k)
      return
    case 'remove':
      login('delete')
      return
    case 'resend':
    case 'logout':
      await submit(op)
      return
    case 'lesson':
      step = 1
      tutorial()
      return
    case 'skip':
    case 'finish':
      if (await act({ op: 'tutorial' })) tool(op === 'finish' ? 'edit' : '')
      return
    case 'guide':
      modal(
        'Çiftlik rehberi',
        row('ui6', 'Toprağı sür', 'Çapa ile kare seç. Fırça ve dikdörtgen arasında geçiş yapabilirsin.') +
          row('ui7', 'Tohum ek', 'Ekim menüsünden çilek seç. İlk çileğin 6 saniyede yetişir.') +
          row(
            'ui8',
            'Hasat yap',
            'Ürünün değerinin dörtte birini hemen alırsın. Kalanı için depodan sat veya sipariş teslim et.',
          ) +
          row(
            'ui5',
            'Canlı bir çiftlik kur',
            'Marketin hayvanlar bölümünden tavuk al. Yumurtayı topladıktan sonra yem ver.',
          ) +
          row(
            'ui12',
            'Düzenle',
            'Çiçek yerleştir, sonra dokunarak taşı. İki parmağınla yakınlaştır. Boşta sürükleyerek gez.',
          ),
        'guide',
      )
      return
    case 'news':
      modal(
        'Haberler',
        row(
          'ui3',
          seasonNames[season(now())],
          escape(rules.news || 'Mevsim görevinde 40 ürün toplayıp özel süs kazan.'),
          good('quests', 'Görevler'),
        ) +
          row(
            'produce24',
            'Günlük hediye',
            f.last === day(now()) ? 'Bugün alındı' : 'Hediyen hazır',
            button('daily', 'Aç'),
          ) +
          f.gifts.map((v) => row('ui11', escape(v), '')).join(''),
        'news',
      )
      return
    case 'tool':
      tool(mode === k ? '' : k)
      return
    case 'seed':
    case 'buy':
      tool(op, k)
      return
    case 'move':
    case 'restore':
      tool(op, '', +k)
      return
    case 'group':
      mode = 'group'
      cells = []
      preview()
      return
    case 'rect':
      rect = !rect
      cells = []
      preview()
      return
    case 'turn':
      dir = dir ? 0 : 1
      cells = cells.map((v) => ({ ...v, dir }))
      preview()
      return
    case 'cancel':
      tool()
      return
    case 'commit':
      await commit()
      return
    case 'collect':
    case 'replow': {
      const o = f.pieces.find((v) => v.uid === +k)
      if (o && (await act({ op: op === 'collect' ? 'harvest' : 'plow', cells: [{ x: o.x, y: o.y }] })))
        tool()
      return
    }
    case 'resell':
    case 'clear':
    case 'store': {
      if (k) selected = [+k]
      const group = f.pieces.filter((v) => selected.includes(v.uid))
      if (op === 'resell') {
        ask(
          'Satışı onayla',
          group.length +
            ' nesne satılacak. Alacağın altın ' +
            group.reduce((s, v) => s + Math.floor((v.paid || 0) / 2), 0) +
            '.',
          'confirmed',
        )
        return
      }
      if (await act({ op, uids: selected })) tool('edit')
      return
    }
    case 'confirmed':
      if (await act({ op: 'resell', uids: selected })) tool('edit')
      return
    case 'undo':
      if (await act({ op })) tool('edit')
      return
    case 'feed':
    case 'rotate':
    case 'rush':
    case 'take':
    case 'queue':
    case 'upgrade':
      if (await act({ op, uid: +k, recipe: arg })) {
        const o = f.pieces.find((v) => v.uid === +k)
        if (o && ['take', 'queue', 'upgrade', 'rush'].includes(op)) inspect(o, true)
        else tool()
      }
      return
    case 'shop':
      if (!visit) shop(k as Category)
      return
    case 'filter':
      openOnly = !openOnly
      el('filter').classList.toggle('on', openOnly)
      shopCards()
      return
    case 'expand':
      if (await act({ op, id: k })) tool()
      return
    case 'stock':
      stock(k)
      return
    case 'capacity':
    case 'sell':
      if (await act({ op, id: k, qty: +arg || 1 })) stock(panel.split(':')[1])
      return
    case 'quests':
      missions()
      return
    case 'missions':
      missions(k)
      return
    case 'orders':
      missions('orders')
      return
    case 'order':
    case 'claim':
      if (await act({ op, id: k })) missions(panel.split(':')[1])
      return
    case 'daily':
      daily()
      return
    case 'getday':
      if (await act({ op: 'daily' })) {
        modal(
          'Hediyen açıldı',
          '<div class="center">' +
            icon('produce24', 104) +
            '<h2>' +
            dailyPrizes[(f.streak - 1) % 7] +
            '</h2>' +
            good('close', 'Harika') +
            '</div>',
          'reward',
        )
      }
      return
    case 'social':
      await people(k)
      return
    case 'search':
      term = (el('term') as HTMLInputElement).value
      await people(ordering)
      return
    case 'visit':
      await showVisit(k)
      return
    case 'tie':
      if (await act({ op: k, other: arg }, 'social')) {
        if (visit) await showVisit(arg)
        else await people(ordering)
      }
      return
    case 'studio':
    case 'admin':
      management(op, { api, modal, notice, close, sync, state, escape, scene })
      return
  }
}
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do]')
  if (b) void run(b.dataset.do!).catch((e) => notice(e.message))
})
el('shade').onclick = close
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (panel) close()
    else tool()
  }
})
window.addEventListener('offline', () => {
  if (!guest) offline()
})
window.addEventListener('online', () => sync(true))
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && f) void sync()
})
setInterval(() => {
  if (!f || document.hidden) return
  if (f.today !== day(now())) {
    refresh(f, now(), rules)
    hud()
  }
  document.querySelectorAll<HTMLElement>('[data-time]').forEach((v) => {
    const t = Number(v.dataset.time)
    v.textContent = t <= now() ? 'Hazır' : left(t)
    if (panel === 'inspect' && t <= now() && v.closest('#body')) {
      const o = f.pieces.find((p) => p.uid === target)
      if (o) inspect(o, true)
    }
  })
}, 1000)
field.oncontextmenu = (e) => {
  e.preventDefault()
  tool()
}
void sync(false, opening).then(() => {
  if (location.hash && /^#(verify|reset)=[a-f0-9]{64}$/.test(location.hash) && !__SITES__) {
    const [k, code] = location.hash.slice(1).split('=')
    login(k, code)
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
})

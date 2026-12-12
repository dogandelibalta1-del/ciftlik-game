import { season, seasonNames, recipes } from './catalog.ts'
import { level, winterHoliday } from './progression.ts'
import { value } from './inventory.ts'
import type { Catalog, Rules } from './catalog.ts'
import type { Farm } from './farm.ts'
export function goals(f: Farm, c: Catalog, t: number, rules: Rules = {}) {
  const list: {
    id: string
    name: string
    n: number
    max: number
    gold: number
    xp: number
    gems: number
    badge: boolean
    prize?: string
  }[] = []
  const stat = (k: string) => f.stats[k] || 0
  function add(
    id: string,
    name: string,
    max: number,
    gold: number,
    xp = 8,
    n = stat(id),
    badge = false,
    gems = 0,
    prize?: string,
  ) {
    list.push({ id, name, max, gold, xp, n, badge, gems, prize })
  }
  add('plow', '6 kare toprak sür', 6, 35)
  add('berry', '6 çilek ek', 6, 45)
  add('harvest', 'İlk hasadını yap', 1, 25)
  add('hen', 'Bir tavuk al', 1, 30)
  add('apple', 'Bir elma ağacı dik', 1, 40)
  add('fence', 'Çit döşe', 1, 20)
  add('factory', 'Üretim tesisi kur', 1, 75)
  add('daily', 'Bugün 8 ürün biç', 8, 65, 16)
  add('weekly', 'Bu hafta 60 ürün biç', 60, 240, 45, stat('weekly'), false, 2)
  add('level', '5. seviyeye ulaş', 5, 100, 25, level(f))
  add('decor', 'Bahçene 3 süs ekle', 3, 40)
  if (stat('factory')) add('production', '5 mamul hazırla', 5, 125, 30)
  if (stat('friends')) add('help', 'Bugün bir komşunu sula', 1, 25)
  add(
    'festival',
    seasonNames[season(t)] + ' · 40 ürün topla',
    40,
    160,
    40,
    stat('season'),
    false,
    1,
    ['d48', 'd47', 'd35', 'd20'][season(t)],
  )
  if (winterHoliday(t))
    add('newyear', 'Yeni yıl sofrası · 24 ürün hasat et', 24, 185, 30, stat('newyear'), false, 2, 'd21')
  if (rules.challenge && t < rules.challenge.until)
    add('event', rules.challenge.title, rules.challenge.target, rules.challenge.prize, 25, stat('event'))
  const unique = (cats: string[]) => f.found.filter((k) => !!c[k] && cats.includes(c[k].cat)).length
  ;[
    ['Hasatçı', 100, stat('harvest')],
    ['Tarla ustası', 1000, stat('harvest')],
    ['Fidancı', 50, stat('tree')],
    ['Çoban', 100, stat('animal')],
    [
      'Mimar',
      20,
      Object.values(c).filter((i) => ['building', 'factory'].includes(i.cat) && stat('bought.' + i.id))
        .length,
    ],
    ['Büyük arazi', 32, f.size],
    ['Botanikçi', 30, unique(['seed'])],
    ['Mahalle', 10, stat('friends')],
  ].forEach(([name, max, n], i) => add('badge' + i, String(name), +max, 250, 80, +n, true, 3))
  return list
}
export function orders(f: Farm, c: Catalog, t = Date.now()) {
  const active = new Set([...f.pieces, ...f.stored].map((o) => o.id)),
    lv = level(f)
  const possible = new Set(
    Object.values(c)
      .filter(
        (i) =>
          (i.cat === 'seed' && i.level <= lv && (i.season == null || i.season === season(t))) ||
          (['tree', 'animal'].includes(i.cat) && active.has(i.id)),
      )
      .map((i) => i.id),
  )
  for (const r of recipes)
    if (active.has(r.shop) && Object.keys(r.inputs).every((k) => possible.has(k))) possible.add(r.id)
  const pool = [...possible]
  return Array.from({ length: Math.min(pool.length, 4) }, (_, i) => {
    const id = pool[(f.orders + i) % pool.length],
      qty = c[id]?.cat === 'seed' ? 4 + ((f.orders + i) % 7) : c[id]?.cat === 'animal' ? 3 : 2
    return { id, qty, gold: Math.ceil(value(c, id) * qty * 1.35), xp: qty + 6 }
  })
}

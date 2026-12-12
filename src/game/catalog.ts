export type Category =
  | 'seed'
  | 'tree'
  | 'animal'
  | 'building'
  | 'factory'
  | 'decor'
  | 'fence'
  | 'road'
  | 'tool'
  | 'special'
  | 'land'
export const labels: Record<Category, string> = {
  seed: 'Tohumlar',
  tree: 'Ağaçlar',
  animal: 'Hayvanlar',
  building: 'Binalar',
  factory: 'Üretim',
  decor: 'Dekorasyon',
  fence: 'Çitler',
  road: 'Yollar',
  tool: 'Araçlar',
  land: 'Arazi',
  special: 'Özel',
}
export const economy = {
  gold: 1000,
  gems: 10,
  plow: 1,
  feed: 3,
  speed: 1,
  capacity: 80,
  capacityStep: 40,
  upgrade: 300,
  queue: 2,
}
export type Item = {
  id: string
  name: string
  cat: Category
  art: string
  price: number
  level: number
  w: number
  h: number
  minutes: number
  sale: number
  plant: number
  xp: number
  wilt: number
  product: string
  premium?: boolean
  rotate?: boolean
  season?: number
}
export type Recipe = {
  shop: string
  inputs: Record<string, number>
  name: string
  id: string
  cost: number
  minutes: number
  sale: number
}
export const base: Record<string, Item> = Object.create(null)
function add(
  id: string,
  name: string,
  cat: Category,
  art: string,
  price: number,
  level: number,
  opts: Partial<Item> = {},
) {
  base[id] = {
    id,
    name,
    cat,
    art,
    price,
    level,
    w: 1,
    h: 1,
    minutes: 0,
    sale: 0,
    plant: 0,
    xp: 1,
    wilt: 0,
    product: name,
    ...opts,
  }
}
const seeds =
  'Çilek|Marul|Turp|Havuç|Buğday|Domates|Salatalık|Patates|Soğan|Biber|Patlıcan|Mısır|Bezelye|Fasulye|Lahana|Ayçiçeği|Karpuz|Kavun|Pirinç|Balkabağı|Pamuk|Brokoli|Sarımsak|Lavanta|Üzüm|Şeker kamışı|Kırmızı lahana|Kahve|Ananas|Kakao'.split(
    '|',
  )
const growth = [
  5, 10, 15, 30, 60, 120, 120, 180, 240, 240, 360, 360, 480, 480, 600, 720, 720, 720, 960, 960, 1080,
  1080, 1200, 1440, 1440, 1440, 1440, 2160, 2880, 2880,
]
const unlock = [
  1, 1, 2, 2, 2, 3, 4, 5, 6, 7, 8, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 34, 38,
  42,
]
seeds.forEach((name, i) => {
  const minutes = growth[i],
    price = 4 + Math.round(Math.sqrt(minutes) * 1.25) + i
  add('s' + i, name, 'seed', 'crop' + i, price, unlock[i], {
    minutes,
    sale: price + 3 + Math.round(2.1 * Math.sqrt(minutes)) + i,
    plant: 1 + Math.floor(i / 6),
    xp: 2 + Math.round(Math.sqrt(minutes) / 2),
    wilt: Math.max(360, minutes * 2),
  })
})
export const fruitColors = [
  '#e33118',
  '#d2e633',
  '#bf1232',
  '#ff8d0c',
  '#ffda00',
  '#ff9166',
  '#81347f',
  '#954685',
  '#788333',
  '#b97437',
  '#e2b775',
  '#d32214',
  '#ffdd19',
  '#a16c32',
  '#446822',
]
'Elma|Armut|Kiraz|Portakal|Limon|Şeftali|Erik|İncir|Zeytin|Ceviz|Badem|Nar|Muz|Hindistan cevizi|Avokado'
  .split('|')
  .forEach((name, i) =>
    add('t' + i, name, 'tree', 'grove' + i, 70 + 45 * i, 1 + 2 * i, {
      sale: 16 + i * 6,
      minutes: 30 + 30 * i,
      xp: 4 + i,
    }),
  )
const products =
  'Yumurta|Süt|Yün|Keçi sütü|Ördek yumurtası|Kaz yumurtası|Hindi tüyü|Trüf|Binicilik bileti|Angora yünü|Bal'.split(
    '|',
  )
'Tavuk|İnek|Koyun|Keçi|Ördek|Kaz|Hindi|Domuz|At|Tavşan|Arı'
  .split('|')
  .forEach((name, i) =>
    add(
      'a' + i,
      name,
      'animal',
      'life' + i,
      [60, 190, 240, 210, 100, 160, 300, 450, 630, 120, 280][i],
      [1, 3, 4, 5, 2, 6, 7, 9, 10, 3, 6][i],
      {
        minutes: [15, 60, 120, 75, 30, 45, 180, 240, 360, 45, 90][i],
        sale: [14, 39, 54, 47, 21, 32, 64, 95, 140, 26, 62][i],
        product: products[i],
        xp: 5 + i,
      },
    ),
  )
export const recipes: Recipe[] = []
function recipe(
  shop: string,
  inputs: Record<string, number>,
  id: string,
  name: string,
  minutes: number,
  cost: number,
  sale: number,
) {
  recipes.push({ shop, inputs, name, id, minutes, cost, sale })
}
recipe('mill', { s4: 2 }, 'flour', 'Un', 10, 4, 96)
recipe('water', { s4: 2 }, 'flour', 'Un', 7, 6, 96)
recipe('oven', { flour: 1 }, 'bread', 'Köy ekmeği', 15, 6, 136)
recipe('oven', { flour: 1, a0: 2 }, 'cake', 'Kek', 25, 12, 192)
recipe('milk', { a1: 2 }, 'cream', 'Krema', 20, 8, 126)
recipe('cheese', { a1: 3 }, 'cheddar', 'Peynir', 35, 12, 210)
recipe('jam', { s0: 3 }, 'berry', 'Çilek reçeli', 8, 4, 70)
recipe('jam', { t2: 2 }, 'cherry', 'Kiraz reçeli', 20, 7, 102)
recipe('feed', { s11: 1 }, 'food', 'Besleyici yem', 10, 3, 112)
recipe('weave', { a2: 2 }, 'cloth', 'Kumaş', 25, 12, 187)
recipe('press', { s15: 2 }, 'oil', 'Ayçiçek yağı', 40, 14, 318)
recipe('honey', { a10: 2 }, 'jar', 'Süzme bal', 30, 10, 195)
recipe('apiary', { a10: 1 }, 'wax', 'Balmumu', 15, 7, 102)
const buildings = [
  'home',
  'barn',
  'mill',
  'coop',
  'market',
  'dairy',
  'stable',
  'sheep',
  'pig',
  'glass',
  'silo',
  'water',
  'storage',
  'feed',
  'oven',
  'milk',
  'jam',
  'cheese',
  'honey',
  'tower',
  'garage',
  'shed',
  'apiary',
  'tractor',
  'weave',
  'press',
]
const houses =
  'Çiftlik evi|Kırmızı ahır|Yel değirmeni|Tavuk kümesi|Çiftlik marketi|İnek ahırı|At ahırı|Koyun ağılı|Domuz ağılı|Sera|Tahıl silosu|Su değirmeni|Depo|Yem fabrikası|Fırın|Süt işleme tesisi|Reçel atölyesi|Peynir mandırası|Bal üretim tesisi|Su kulesi|Garaj|Bahçe kulübesi|Arıcılık tesisi|Traktör garajı|Dokuma atölyesi|Yağ presi'.split(
    '|',
  )
buildings.forEach((id, i) => {
  const [w, h] = [
    '33',
    '32',
    '22',
    '22',
    '22',
    '32',
    '23',
    '22',
    '22',
    '23',
    '11',
    '33',
    '22',
    '22',
    '22',
    '22',
    '22',
    '22',
    '22',
    '11',
    '22',
    '11',
    '12',
    '32',
    '22',
    '22',
  ][i]
    .split('')
    .map(Number)
  add(
    id,
    houses[i],
    recipes.some((r) => r.shop === id) ? 'factory' : 'building',
    i < 5 ? 'village' + i : i < 25 ? 'works' + (i - 5) : 'extra20',
    [
      820, 370, 275, 180, 210, 430, 650, 395, 480, 620, 280, 1200, 380, 420, 465, 510, 230, 680, 720, 380,
      560, 160, 350, 740, 650, 790,
    ][i],
    [3, 2, 2, 1, 3, 4, 9, 5, 8, 7, 5, 12, 4, 8, 3, 4, 1, 6, 8, 5, 8, 1, 6, 10, 7, 12][i],
    { w, h, xp: 8 + (i % 5) },
  )
})
const decorations =
  'Papatya|Lale|Sardunya|Lavanta çalısı|Budanmış ağaç|Tahta bank|Sokak lambası|Fıskiye|Nilüfer göleti|Ahşap köprü|Tavşan heykeli|Korkuluk|Saman balyası|Meyve kasası|Fıçı|El arabası|Kırmızı traktör|Piknik masası|Gül kemeri|Posta kutusu|Bal kabağı feneri|Yılbaşı ağacı|Kardan adam|Bisiklet|Çiçek arabası|Ortanca|Gül çalısı|Mor salkım|Kalp ağacı|Mantar ev|Bahçe salıncağı|Mavi bank|Kuş havuzu|Kuş yuvası|Bahçe şemsiyesi|Ayçiçeği demeti|Odun yığını|Kamp ateşi|Sulama kabı|Bahçe aletleri|Yeşil traktör|Mavi kamyonet|At arabası|Rüzgâr çanı|Bahçe cücesi|Taş kuyu|Çilek tezgâhı|Bahar ağacı|Karlı çam|Altın kupa'.split(
    '|',
  )
decorations.forEach((name, i) => {
  const large = [7, 8, 16, 17, 30, 40, 41, 42].includes(i)
  add(
    'd' + i,
    name,
    [16, 38, 39, 40, 41].includes(i) ? 'tool' : [28, 49].includes(i) ? 'special' : 'decor',
    i === 45 ? 'village5' : i < 25 ? 'garden' + i : 'extra' + (i - 25),
    [28, 49].includes(i) ? 5 : 12 + ((i * 13) % 166),
    i < 3 || [11, 12, 19, 45].includes(i) ? 1 : 2 + Math.floor(i * 1.6),
    { w: large || i === 9 ? 2 : 1, h: large ? 2 : 1, premium: [28, 49].includes(i) },
  )
})
const gardenExtras = ['village6', 'village7', 'village8', 'life11', 'produce22', 'produce24', 'ui15']
'Meşe|Çam korusu|Kır çiçekleri|Süs kovanı|Galvaniz suluk|Hediye kutusu|Mavi suluk'
  .split('|')
  .forEach((name, i) =>
    add(
      'd' + (50 + i),
      name,
      'decor',
      gardenExtras[i],
      36 + i * 8,
      [4, 6, 2, 5, 3, 1, 1][i],
      i === 5 ? { season: 0 } : {},
    ),
  )
'Beyaz çit|Ahşap çit|Ceviz çit|Taş duvar|Demir çit|Bitkisel çit|Bahçe kapısı'
  .split('|')
  .forEach((name, i) => add('f' + i, name, 'fence', 'rail' + i, 3 + i * 2, i + 1, { rotate: true }))
'Toprak yol|Taş yol|Arnavut kaldırımı|Tuğla yol|Ahşap yol|Çakıl yol|Mermer yol'
  .split('|')
  .forEach((name, i) => add('r' + i, name, 'road', 'path' + i, 2 + i * 2, Math.max(i, 1)))
export const sizes = [12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64]
sizes
  .slice(1)
  .forEach((n, i) =>
    add(
      'land' + n,
      n + ' × ' + n,
      'land',
      'ui13',
      Math.round(750 * 1.94 ** i),
      [3, 6, 10, 14, 20, 28, 40, 55, 72, 90][i],
      { w: n, h: n },
    ),
  )
export const levelXP = (level: number) => Math.round(20 + level * 9 + level ** 1.68 * 2)
export function progress(total: number) {
  let level = 1
  while (level < 100 && total >= levelXP(level)) {
    total -= levelXP(level++)
  }
  return { level, into: total, need: levelXP(level) }
}
export const seasonNames = ['Kış festivali', 'Bahar festivali', 'Yaz hasadı', 'Sonbahar festivali']
export function season(t: number) {
  return Math.floor(((new Date(t + 10800000).getUTCMonth() + 1) % 12) / 3)
}
export const day = (t: number) => new Date(t + 10800000).toISOString().slice(0, 10)
export const week = (t: number) => String(Math.floor(((t + 10800000) / 86400000 + 3) / 7))
export type Catalog = Record<string, Item>
export type Tuning = {
  src?: string
  scale?: number
  x?: number
  y?: number
  ax?: number
  ay?: number
  frames?: number
  layer?: number
}
export type Rules = {
  items?: Record<string, Item>
  art?: Record<string, Tuning>
  news?: string
  challenge?: { title: string; target: number; until: number; start: number; prize: number }
}
export function catalog(rules: Rules): Catalog {
  return Object.assign(Object.create(null), base, rules.items || {})
}
const goodsArt = [
  ...products.map((_, i) => 'a' + i),
  'flour',
  'bread',
  'cake',
  'cream',
  'cheddar',
  'berry',
  'cherry',
  'food',
  'cloth',
  'oil',
  'jar',
  'wax',
]
export function goods(c: Catalog, id: string) {
  const index = goodsArt.indexOf(id)
  let r = recipes.find((r) => r.id === id)
  return {
    name: c[id]?.product || r?.name || id,
    sale: c[id]?.sale || r?.sale || 0,
    art:
      index >= 0
        ? 'produce' + index
        : c[id]?.cat === 'tree'
          ? 'orchard' + id.slice(1)
          : c[id]?.art || c[r?.shop || 'home'].art,
  }
}

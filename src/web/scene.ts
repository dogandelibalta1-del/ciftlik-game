import { Board, dimensions, iso, grid, depth, key } from '../game/space.ts'
import type { Piece, Point } from '../game/space.ts'
import { base, season } from '../game/catalog.ts'
import type { Catalog, Rules } from '../game/catalog.ts'
import { plantStage, ready } from '../game/farm.ts'
import { canv, fence, oval, rng, shape, stamp, tile } from './assets.ts'
type G = CanvasRenderingContext2D
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi))
const ring = (g: G, x: number, y: number, r: number, fill: string) => oval(g, x, y, r, r, fill)
function meadow() {
  const g = canv(1536, 1024),
    rand = rng(354)
  g.fillStyle = '#91c844'
  g.fillRect(0, 0, 1536, 1024)
  for (let k = 0; k < 1800; k++) {
    const x = rand() * 1536,
      y = rand() * 1024,
      r = 12 + rand() * 100
    if (x < r || y < r || x > 1536 - r || y > 1024 - r) continue
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, rand() > 0.5 ? '#e9f45d39' : '#539f2829')
    grad.addColorStop(1, '#91c84400')
    oval(g, x, y, r, r, grad)
  }
  for (let k = 0; k < 44000; k++) {
    const x = rand() * 1536,
      y = rand() * 1024
    oval(g, x, y, rand() * 4, 0.4 + rand(), rand() < 0.55 ? '#4d8e2621' : '#ecf97630')
  }
  for (let k = 0; k < 1120; k++) {
    const x = rand() * 1536,
      y = rand() * 1024,
      h = 3 + rand() * 7
    for (let i = -1; i <= 1; i++) {
      let a = x + i * 2
      shape(
        g,
        [
          [a - 1, y],
          [a + 1, y],
          [a + i * 3, y - h * (1 - 0.25 * Math.abs(i))],
        ],
        i === -1 ? '#d2e95699' : '#559f2690',
      )
    }
    if (rand() < 0.09) {
      for (let i = 0; i < 3; i++) {
        const a = x + rand() * 14 - 7,
          b = y - rand() * 7
        ring(g, a, b, 2.8, i === 2 ? '#ffe05c' : '#fffde1')
        ring(g, a, b, 1.25, '#f5ba35')
      }
    }
  }
  return g.canvas
}
function plants(g: G, o: Piece, t: number, c: Catalog, rules: Rules) {
  const stage = plantStage(o, t)
  if (stage < 0) return
  for (const [x, y] of [
    [0, -12],
    [-25, 1],
    [25, 1],
    [0, 14],
  ]) {
    if (!stage) {
      oval(g, x, y, 5, 2.8, '#663615')
      oval(g, x, y - 1, 3.8, 1.9, '#f9d270')
      continue
    }
    if (stage === 5) {
      shape(
        g,
        [
          [x - 3, y],
          [x - 4, y - 14],
          [x + 6, y - 8],
          [x + 7, y - 5],
          [x, y - 10],
          [x + 1, y],
        ],
        '#885026',
        '#622e13',
      )
      oval(g, x - 7, y - 6, 7, 3, '#bc8b37')
      continue
    }
    if (stage < 3) {
      let h = stage * 8
      g.save()
      g.translate(x, y)
      g.rotate(0.02 * Math.sin(t / 600 + o.uid))
      shape(
        g,
        [
          [-2, 0],
          [-1, -h - 3],
          [2, -h],
          [2, 0],
        ],
        '#4d811d',
        '#405919',
      )
      for (let j = 0; j < stage * 2; j++) {
        let s = j % 2 ? -1 : 1
        g.save()
        g.translate(0, -h * 0.55 - Math.floor(j / 2) * 6)
        g.rotate(s * 0.44)
        oval(g, -s * 6, 0, 9, 4, '#356b18')
        oval(g, -s * 6, -1, 8.5, 3.8, j > 1 ? '#9fd839' : '#7cc630')
        oval(g, -s * 6, -2, 6, 1, '#cbf363')
        g.restore()
      }
      g.restore()
    } else {
      const w = stage === 3 ? 29 : 43
      g.save()
      g.translate(x, y)
      g.rotate(0.024 * Math.sin(t / 850 + o.uid + x))
      stamp(
        g,
        stage === 3 ? c[o.crop!].art.replace(/^crop/, 'young') : c[o.crop!].art,
        0,
        2,
        w,
        0,
        rules.art?.[o.crop!],
        t,
      )
      g.restore()
    }
  }
}
function orchard(g: G, o: Piece, t: number, width: number, height: number) {
  const species = +o.id.slice(1),
    stage = ready(o, t) ? 2 : t > (o.start! + o.end!) / 2 ? 1 : 0
  if (!stage) return
  const points =
    species === 13 || species === 12
      ? [
          [0.45, 0.43],
          [0.54, 0.44],
          [0.5, 0.47],
        ]
      : [
          [0.31, 0.27],
          [0.57, 0.18],
          [0.68, 0.36],
          [0.78, 0.5],
          [0.43, 0.42],
          [0.23, 0.53],
          [0.54, 0.59],
          [0.36, 0.62],
          [0.16, 0.39],
        ]
  for (const [a, b] of points) {
    const x = (a - 0.5) * width,
      y = (b - 1) * height + 7,
      r = width * (stage === 2 ? 0.053 : 0.032)
    if (stage === 2) {
      stamp(g, 'orchard' + species, x, y + r, 2.25 * r)
      continue
    }
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.25, 0, x, y, r)
    gr.addColorStop(0, '#fff5ae')
    gr.addColorStop(0.38, '#c8e443')
    gr.addColorStop(1, '#598116')
    oval(g, x + 1, y + 2, r, r, '#48201d77')
    oval(g, x, y, r, species === 1 ? r * 1.28 : r, gr)
    oval(g, x + 2, y - r, 3.5, 1.7, '#487820')
  }
}
export class Scene {
  canvas: HTMLCanvasElement
  g: G
  grass = meadow()
  W = 0
  H = 0
  dpr = 1
  z = 1
  cx = 0
  cy = 340
  size = 12
  c: Catalog = base
  rules: Rules = {}
  b = new Board(12, [], base)
  sorted: Piece[] = []
  floor: Piece[] = []
  woods: { x: number; y: number; kind: string; w: number }[] = []
  marks: { o: Piece; ok: boolean; ghost?: boolean }[] = []
  gridOn = false
  hits: { left: number; top: number; w: number; h: number; o: Piece }[] = []
  fx: { x: number; y: number; t: number; label: string; op: string }[] = []
  clock = () => Date.now()
  low = navigator.hardwareConcurrency <= 4
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.g = canvas.getContext('2d', { alpha: false })!
    this.resize()
    this.reset()
    window.addEventListener('resize', () => this.resize())
    let last = 0
    const frame = (t: number) => {
      if (t - last >= (this.low ? 31 : 15) && !document.hidden) {
        last = t
        this.draw(this.clock())
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  resize() {
    this.W = innerWidth
    this.H = innerHeight
    this.dpr = Math.min(devicePixelRatio || 1, this.low ? 1.45 : 2)
    this.canvas.width = this.W * this.dpr
    this.canvas.height = this.H * this.dpr
  }
  reset() {
    this.z =
      this.W < 560 && this.H > this.W
        ? clamp(this.W / 1050, 0.32, 0.52)
        : clamp(Math.min(this.W / 1420, this.H / 870), 0.38, 1.18)
    this.cx = this.W < 560 ? 33 : 0
    this.cy = 315
  }
  center(p: Point) {
    const x = iso(p.x + 0.5, p.y + 0.5)
    this.cx = x.x
    this.cy = x.y - 30
  }
  zoom(factor: number, x = this.W / 2, y = this.H / 2) {
    const a = this.world(x, y)
    this.z = clamp(this.z * factor, 0.22, 2.45)
    const b = this.world(x, y)
    this.cx += a.x - b.x
    this.cy += a.y - b.y
    this.limit()
  }
  limit() {
    this.cx = clamp(this.cx, -this.size * 64, this.size * 64)
    this.cy = clamp(this.cy, 0, this.size * 64)
  }
  world(x: number, y: number) {
    return { x: (x - this.W / 2) / this.z + this.cx, y: (y - this.H / 2) / this.z + this.cy }
  }
  cell(x: number, y: number) {
    const a = this.world(x, y)
    return grid(a.x, a.y)
  }
  hit(x: number, y: number) {
    const p = this.cell(x, y),
      q = this.world(x, y)
    const found = this.hits.findLast((v) => {
      if (q.x < v.left || q.x > v.left + v.w || q.y < v.top || q.y > v.top + v.h) return false
      if (this.c[v.o.id]?.cat === 'fence') {
        const relX = (q.x - v.left - 27) * (v.o.dir ? -1 : 1)
        return Math.abs(q.y - v.top - 17 - relX * 0.5) < 14
      }
      const rx = Math.abs((q.x - v.left) / v.w - 0.5) * 2,
        ry = (q.y - v.top) / v.h
      return rx < 0.48 + ry * 1.85 && rx < 1.6 - ry * 0.72
    })
    return found?.o || this.b.get(Math.floor(p.x), Math.floor(p.y))
  }
  set(size: number, pieces: Piece[], c: Catalog, rules: Rules) {
    this.size = size
    this.c = c
    this.rules = rules
    this.b = new Board(size, pieces, c)
    this.sorted = depth(
      pieces.filter((o) => c[o.id]?.cat !== 'road'),
      c,
    ).sort((a, b) => (rules.art?.[a.id]?.layer || 0) - (rules.art?.[b.id]?.layer || 0))
    this.floor = pieces.filter((o) => o.id === 'plot' || c[o.id]?.cat === 'road')
    const rnd = rng(1215)
    this.woods = []
    for (let i = -9; i < size + 9; i++)
      for (let j = -9; j < size + 9; j++) {
        if (i >= 0 && i < size && j >= 0 && j < size) continue
        let { x, y } = iso(i + rnd(), j + rnd()),
          r = rnd(),
          back = i < 0 || j < 0
        if (Math.abs(this.river(x) - y) < 75) continue
        if (!back && i <= size + 1 && j <= size + 1) r = 0.4
        const kind =
          r < 0.23
            ? 'village7'
            : r < 0.38
              ? 'village6'
              : r < 0.62
                ? 'village8'
                : r < 0.68
                  ? 'garden0'
                  : null
        if (kind)
          this.woods.push({
            x,
            y,
            kind,
            w: (kind === 'village8' ? 84 : kind === 'garden0' ? 43 : 160) * (0.68 + rnd() * 0.58),
          })
      }
    this.woods.sort((a, b) => a.y - b.y)
  }
  river(x: number) {
    return 32 * this.size + Math.abs(x) * -0.48 + this.size * 32 + 100 + 40 * Math.sin(x / 230)
  }
  draw(t: number) {
    const g = this.g,
      z = this.z,
      d = this.dpr,
      top = this.world(0, 0),
      bottom = this.world(this.W, this.H)
    const seen = (x: number, y: number, r: number) =>
      x + r > top.x && x - r < bottom.x && y + r > top.y && y - r < bottom.y + r
    g.setTransform(z * d, 0, 0, z * d, -top.x * d * z, -top.y * d * z)
    g.fillStyle = g.createPattern(this.grass, 'repeat')!
    g.fillRect(top.x, top.y, this.W / z + 1, this.H / z + 1)
    g.fillStyle = ['#b0e7f13b', '#49bc5814', '#efed5111', '#edaa3331'][season(t)]
    g.fillRect(top.x, top.y, this.W / z + 1, this.H / z + 1)
    g.save()
    g.lineJoin = 'round'
    g.beginPath()
    for (let i = Math.floor(top.x / 18) - 2; i < bottom.x / 18 + 3; i++)
      g.lineTo(i * 18, this.river(i * 18))
    for (const [color, w] of [
      ['#6aa132', 124],
      ['#bfa161', 112],
      ['#ffe7a6', 102],
      ['#48b3c0', 91],
      ['#63d4d3', 81],
      ['#4cc1ce', 62],
    ] as [string, number][]) {
      g.strokeStyle = color
      g.lineWidth = w
      g.stroke()
    }
    for (let i = Math.floor(top.x / 50); i < bottom.x / 50; i++) {
      let x = i * 50 + Math.sin(t / 1500 + i) * 13
      oval(g, x, this.river(x) + Math.sin(i * 65) * 24, 8 + Math.cos(i) * 6, 1.3, '#ffffffa3')
    }
    g.restore()
    const climate = season(t)
    for (const v of this.woods)
      if (seen(v.x, v.y, v.w * 1.4)) {
        oval(g, v.x + 6, v.y - 1, v.w * 0.41, v.w * 0.119, '#3a671d42')
        const variant =
          climate === 0 && v.kind === 'village7' && v.x % 7 > 1
            ? 'extra23'
            : climate === 1 && v.kind === 'village6' && v.x % 5 > 1
              ? 'extra22'
              : climate === 2 && v.kind === 'garden0'
                ? 'extra10'
                : climate === 3 && v.kind === 'garden0'
                  ? 'garden20'
                  : v.kind
        stamp(g, variant, v.x, v.y, v.w)
      }
    const a = this.size * 64
    shape(
      g,
      [
        [0, 0],
        [a, a / 2],
        [0, a],
        [-a, a / 2],
      ],
      '#c4f84929',
      '#72ae3990',
      5,
    )
    g.setLineDash([10, 10])
    g.strokeStyle = '#f4ffacb0'
    g.lineWidth = 2
    g.stroke()
    g.setLineDash([])
    if (this.gridOn) {
      g.beginPath()
      for (let i = 0; i <= this.size; i++)
        for (const s of [-1, 1]) {
          g.moveTo(s * i * 64, i * 32)
          g.lineTo((i - this.size) * 64 * s, (i + this.size) * 32)
        }
      g.strokeStyle = '#467c367d'
      g.lineWidth = 1 / z
      g.stroke()
    }
    for (const o of this.floor) {
      const p = iso(o.x + 0.5, o.y + 0.5)
      if (!seen(p.x, p.y, 80)) continue
      let type = o.id === 'plot' ? (o.used ? -2 : -1) : +o.id.slice(1),
        mask = 0
      if (type >= 0)
        [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ].forEach(([i, j], k) => {
          if (this.c[this.b.get(o.x + i, o.y + j)?.id || '']?.cat === 'road') mask |= 1 << k
        })
      g.drawImage(tile(type, mask), p.x - 65, p.y - 33, 130, 66)
    }
    const posts = new Set<string>()
    this.hits = []
    for (const o of this.sorted) {
      const [w, h] = dimensions(o, this.c),
        q = iso(o.x + w / 2, o.y + h / 2)
      if (!seen(q.x, q.y, Math.max(1, w + h) * 85 + 90)) continue
      g.save()
      g.translate(q.x, q.y)
      if (o.id === 'plot') plants(g, o, t, this.c, this.rules)
      else if (!w || !h) {
        g.translate(o.dir ? 32 : -32, -16)
        const start = key(o.x, o.y),
          end = key(o.x + w, o.y + h)
        fence(g, +o.id.slice(1), o.dir || 0, [!posts.has(start), !posts.has(end)])
        posts.add(start)
        posts.add(end)
        this.hits.push({ left: q.x - 27, top: q.y - 32, w: 54, h: 30, o })
      } else this.object(g, o, t, q)
      g.restore()
    }
    for (const { o, ok, ghost } of this.marks) {
      const [w, h] = dimensions(o, this.c),
        p = iso(o.x, o.y)
      g.save()
      g.translate(p.x, p.y)
      if (!w || !h) {
        fence(g, +o.id.slice(1), o.dir || 0)
        g.lineWidth = 6
        g.strokeStyle = ok ? '#bcff69' : '#e13428'
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo((w - h) * 64, 32)
        g.stroke()
      } else {
        shape(
          g,
          [
            [0, 0],
            [w * 64, w * 32],
            [(w - h) * 64, (w + h) * 32],
            [-h * 64, h * 32],
          ],
          ok ? '#68ff6473' : '#f130317d',
          ok ? '#f4ffac' : '#ff9476',
          2 / z,
        )
        if (ghost && this.c[o.id]) {
          g.globalAlpha = 0.65
          g.translate((w - h) * 32, (w + h) * 16)
          if (this.c[o.id].cat === 'road') g.drawImage(tile(+o.id.slice(1)), -64, -32, 128, 64)
          else this.object(g, o, t, { x: 0, y: 0 }, true)
        }
      }
      g.restore()
    }
    this.fx = this.fx.filter((p) => t - p.t < 1500)
    for (const p of this.fx) {
      const age = Math.max(0, (t - p.t) / 1500)
      g.save()
      g.translate(p.x, p.y - 38 - 70 * age)
      g.scale(1 / z, 1 / z)
      g.globalAlpha = Math.min(1, (1 - age) * 3)
      if (age < 0.6) {
        g.save()
        g.translate(0, 18)
        g.rotate(Math.sin(age * 11) * 0.35)
        const icon = p.op === 'plow' ? 'ui6' : p.op === 'seed' ? 'ui7' : p.op === 'buy' ? 'ui12' : 'ui8'
        stamp(g, icon, 0, 0, 25 * Math.sin((age / 0.6) * Math.PI) + 1)
        g.restore()
      }
      g.textAlign = 'center'
      g.font = '900 18px system-ui'
      g.lineWidth = 4
      g.strokeStyle = '#683a12'
      g.strokeText(p.label, 0, 0)
      g.fillStyle = '#fff382'
      g.fillText(p.label, 0, 0)
      for (let k = 0; k < 7; k++) {
        let x = Math.sin(k * 9) * age * 43,
          y = 10 + Math.cos(k * 9) * age * 32
        ring(
          g,
          x,
          y,
          3 * (1 - age),
          p.op === 'plow' ? '#965126' : p.op === 'seed' ? '#bcf33d' : '#ffea73',
        )
      }
      g.restore()
    }
  }
  object(g: G, o: Piece, t: number, q: Point, ghost = false) {
    const i = this.c[o.id]
    if (!i) return
    const [w, h] = dimensions(o, this.c),
      type = i.cat,
      animal = type === 'animal',
      tree = type === 'tree',
      house = type === 'building' || type === 'factory'
    let width = house
      ? (w + h) * 60
      : tree
        ? 153
        : animal
          ? [46, 93, 74, 70, 46, 53, 55, 69, 85, 45, 30][+o.id.slice(1)]
          : (w + h) * 42
    if (o.id === 'd11' || o.id === 'd19') width = 62
    if (o.id === 'd0' || o.id === 'd1') width = 63
    if (o.id === 'd50' || o.id === 'd51') width = 139
    if (o.id === 'd53' || o.id === 'd54' || o.id === 'd55' || o.id === 'd56') width = 58
    let y = house ? (w + h) * 13 : tree ? 7 : animal ? 9 : (w + h) * 9,
      x = 0,
      art = i.art
    const time = t / 1000 + o.uid * 8
    if (animal) {
      const phase = time % 12,
        walking = phase > 4 && phase < 8
      x = walking ? 12 * Math.cos((phase - 4) * 1.57) : 12
      y += walking ? -Math.abs(3 * Math.sin(phase * 8)) : Math.sin(time * 2) * 0.8
      if (o.id === 'a10') {
        x = 15 * Math.sin(time * 2)
        y = -25 + 8 * Math.sin(time * 4)
        stamp(g, 'life11', 0, 15, 57)
      }
      art =
        (phase < 2 && o.end ? 'feed' : walking && Math.floor(phase * 6) % 2 ? 'walk' : 'life') +
        o.id.slice(1)
    }
    oval(g, x + 4, 5, width * 0.45, width * 0.13, '#39561642')
    if (house) oval(g, x + 3, 3, width * 0.42, width * 0.119, '#33450940')
    const b = stamp(g, art, x, y, width, 0, this.rules.art?.[o.id], t)
    if (!b) return
    if (tree) orchard(g, o, t, b.w, b.h)
    if (!ghost)
      this.hits.push({
        left: q.x + b.left + b.w * 0.09,
        top: q.y + b.top + b.h * 0.07,
        w: b.w * 0.82,
        h: b.h * 0.93,
        o,
      })
    if (o.id === 'mill' || o.id === 'water') {
      const wind = o.id === 'mill'
      g.save()
      g.translate(b.left + b.w * (wind ? 0.43 : 0.71), b.top + b.h * (wind ? 0.44 : 0.63))
      g.transform(0.87, 0.32, 0, 1, 0, 0)
      g.rotate(time * 0.44)
      let r = b.w * (wind ? 0.52 : 0.225)
      if (!wind) {
        g.beginPath()
        g.arc(0, 0, r, 0, 6.29)
        g.strokeStyle = '#763d14'
        g.lineWidth = 7
        g.stroke()
      }
      for (let j = 0; j < (wind ? 4 : 8); j++) {
        g.rotate(Math.PI / (wind ? 2 : 4))
        shape(
          g,
          [
            [0, -3],
            [r, -4],
            [r, wind ? 17 : 4],
            [r * 0.27, 3],
          ],
          wind ? '#fff2bb' : '#cd8942',
          '#82451a',
          3,
        )
      }
      ring(g, 0, 0, 9, '#68411f')
      ring(g, 0, 0, 5, '#ffbd65')
      g.restore()
    }
    if (o.id === 'd7' || o.id === 'd8')
      for (let n = 0; n < 10; n++) {
        const phase = (time + n * 0.39) % 1
        oval(g, (n - 5) * 9, y - b.h * 0.42 + Math.sin(n * 77) * 9, phase * 9, 1, '#fff9')
      }
    if (((animal && ready(o, t)) || (o.queue?.length && ready(o, t))) && !ghost) {
      const p = b.top - 10 + Math.sin(time * 4) * 4
      ring(g, 0, p, 18, '#654018')
      ring(g, 0, p, 15, '#fff6cd')
      stamp(g, animal ? 'produce' + o.id.slice(1) : 'ui8', 0, p + 12, 24)
      this.hits.push({ left: q.x - 18, top: q.y + p - 18, w: 36, h: 36, o })
    }
  }
}

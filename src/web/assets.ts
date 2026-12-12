import raw from './atlas.json'
import type { Tuning } from '../game/catalog.ts'
const atlas = raw as Record<string, (number | string)[]>
const sheets = new Map<string, HTMLImageElement>()
export function sheet(k: string) {
  if (!sheets.has(k)) {
    const a = new Image()
    a.src = k.startsWith('/') || k.startsWith('data:') ? k : '/art/' + k + '.webp'
    sheets.set(k, a)
  }
  return sheets.get(k)!
}
export function bounds(
  art: string,
  tune?: Tuning,
  time = 0,
): [HTMLImageElement, number, number, number, number] {
  if (tune?.src) {
    const a = sheet(tune.src),
      cols = tune.frames || 1,
      w = a.naturalWidth / cols
    return [a, (Math.floor(time / 170) % cols) * w, 0, w, a.naturalHeight]
  }
  const [s, x, y, w, h] = atlas[art] || atlas.ui13
  return [sheet(String(s)), +x, +y, +w, +h]
}
export function stamp(
  g: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  w: number,
  h = 0,
  config?: Tuning,
  time = 0,
) {
  const [a, l, t, sw, sh] = bounds(id, config, time)
  if (!sw || !a.naturalWidth) return
  w *= config?.scale || 1
  h = h || (w * sh) / sw
  const left = x - w * (config?.ax ?? 0.5) + (config?.x || 0),
    top = y - h * (config?.ay ?? 1) + (config?.y || 0)
  g.drawImage(a, l, t, sw, sh, left, top, w, h)
  return { left, top, w, h }
}
export function canv(w: number, h: number) {
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  return a.getContext('2d')!
}
export function icon(art: string, size = 42) {
  if (/^(rail|path)/.test(art)) {
    return (
      '<img class="icon" alt="" width="' +
      size +
      '" height="' +
      size +
      '" src="' +
      textureIcon(art) +
      '">'
    )
  }
  const [s, x, y, w, h] = atlas[art] || atlas.ui13
  const scale = size / Math.max(+w, +h)
  const img = sheet(String(s))
  const full =
    (
      {
        produce: 500,
        orchard: 500,
        young: 480,
        village: 900,
        ui: 512,
        crop: 560,
        life: 592,
        grove: 820,
        garden: 720,
        extra: 720,
        works: 1090,
      } as Record<string, number>
    )[String(s)] || img.naturalWidth
  return (
    '<i aria-hidden="true" class="icon" style="width:' +
    size +
    'px;height:' +
    size +
    'px"><i style="width:' +
    +w * scale +
    'px;height:' +
    +h * scale +
    'px;background:url(/art/' +
    s +
    '.webp) ' +
    -Number(x) * scale +
    'px ' +
    -Number(y) * scale +
    'px / ' +
    scale * full +
    'px auto"></i></i>'
  )
}
export function shape(
  g: CanvasRenderingContext2D,
  pts: number[][],
  color: string,
  stroke?: string,
  lw = 1,
) {
  g.beginPath()
  for (let i = 0; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
  g.closePath()
  g.fillStyle = color
  g.fill()
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = lw
    g.stroke()
  }
}
export function oval(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | CanvasGradient,
) {
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  g.fillStyle = color
  g.fill()
}
export function rng(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}
export function fence(g: CanvasRenderingContext2D, type: number, dir: number, posts = [true, true]) {
  g.save()
  if (dir) g.scale(-1, 1)
  const [dark, mid, light] = [
    ['#8d6d4c', '#e8d4af', '#fff9dd'],
    ['#693511', '#b57542', '#f6bf73'],
    ['#3b2215', '#774128', '#b16f44'],
    ['#564336', '#a99982', '#eee0c2'],
    ['#333c44', '#607079', '#b6ccca'],
    ['#315f1e', '#61932d', '#bcd856'],
    ['#5e311c', '#b66432', '#ffc46e'],
  ][type]
  const bar = (x: number, y: number, x2: number, y2: number, h: number) => {
    shape(
      g,
      [
        [x, y],
        [x2, y2],
        [x2, y2 - h],
        [x, y - h],
      ],
      mid,
      dark,
      1.6,
    )
    shape(
      g,
      [
        [x, y - h],
        [x2, y2 - h],
        [x2 + 3, y2 - h - 2],
        [x + 3, y - h - 2],
      ],
      light,
      dark,
      0.65,
    )
  }
  if (type === 5) {
    for (let i = 0; i < 65; i += 5) {
      oval(g, i, i / 2 - 11, 11, 14, dark)
      oval(g, i, i / 2 - 16, 10, 13, mid)
      oval(g, i - 1, i / 2 - 24, 7, 4, light)
    }
  } else if (type === 3) {
    for (let i = 0; i < 64; i += 16)
      for (let j = 0; j < 3; j++) bar(i, i / 2 - j * 9, i + 16, i / 2 + 8 - j * 9, 9)
  } else {
    if (type === 4 || type === 6) for (let i = 8; i < 64; i += 8) bar(i, i / 2 - 2, i + 3, i / 2, 28)
    bar(0, -6, 64, 26, 6)
    bar(0, -20, 64, 12, 6)
    if (type === 6) bar(0, -5, 64, 11, 6)
    for (let i = 0; i <= 1; i++)
      if (posts[i]) {
        g.save()
        g.translate(i * 64, i * 32)
        shape(
          g,
          [
            [-5, 0],
            [0, 3],
            [0, -31],
            [-5, -33],
          ],
          light,
          dark,
          1,
        )
        shape(
          g,
          [
            [0, 3],
            [6, 0],
            [6, -33],
            [0, -31],
          ],
          mid,
          dark,
          1,
        )
        shape(
          g,
          [
            [-6, -33],
            [0, -37],
            [6, -33],
            [0, -29],
          ],
          light,
          dark,
          1,
        )
        g.restore()
      }
  }
  g.restore()
}
const tiles = new Map<string, HTMLCanvasElement>()
export function tile(type: number, mask = 15) {
  const id = type + '/' + mask
  if (tiles.has(id)) return tiles.get(id)!
  const g = canv(260, 132),
    random = rng(type + 320),
    soil = type < 0
  g.setTransform(1, 0.5, -1, 0.5, 130, 2)
  const colors = ['#c79452', '#b49a75', '#927b62', '#a35c38', '#946138', '#a29576', '#c4c0a7']
  g.fillStyle = soil ? '#713914' : colors[type]
  g.fillRect(-1, -1, 130, 130)
  g.beginPath()
  g.rect(0, 0, 128, 128)
  g.clip()
  if (soil) {
    g.fillStyle = type === -1 ? '#a45b2a' : '#ad794a'
    g.fillRect(2, 2, 124, 124)
    for (let x = 4; x < 124; x += 24) {
      let shade = g.createLinearGradient(x, 0, x + 24, 0)
      ;(type === -1
        ? ['#753715', '#91441d', '#c57a3e', '#b8652d', '#793918']
        : ['#94603b', '#ae7440', '#bf8a55', '#b9814e', '#935b35']
      ).forEach((s, i) => shade.addColorStop(i * 0.25, s))
      g.fillStyle = shade
      g.fillRect(x, 3, 24, 122)
    }
  } else {
    const side = [25, 32, 21, 38, 16, 12, 42][type]
    for (let y = 1; y < 128; y += side) {
      for (let x = 1 - (Math.floor(y / side) % 2) * side * 0.5; x < 127; x += type === 4 ? 128 : side) {
        const w = type === 4 ? 126 : side - 2
        g.fillStyle = ['#d8b273', '#d7c4a2', '#b0a289', '#d17b4b', '#c99655', '#c8bfac', '#eee4ca'][type]
        g.beginPath()
        g.roundRect(x, y, w, side - 2, type === 1 ? 9 : 3)
        g.fill()
        g.fillStyle = 'rgba(87,57,28,' + random() * 0.2 + ')'
        g.fill()
        g.fillStyle = '#fff6de60'
        g.fillRect(x + 4, y + 1, w - 7, 2)
      }
    }
    for (let i = 0; i < 4; i++) {
      if (!(mask & (1 << i))) {
        g.fillStyle = '#79522d80'
        g.fillRect(0, 0, 128, 4)
        g.fillStyle = '#fae6ad90'
        g.fillRect(0, 4, 128, 2)
      }
      g.translate(128, 0)
      g.rotate(Math.PI / 2)
    }
  }
  for (let i = 0; i < (soil ? 560 : 170); i++) {
    const d = random() * 2 + 0.4
    oval(g, random() * 128, random() * 128, d, d * 0.85, random() > 0.42 ? '#37160338' : '#ffe09635')
  }
  tiles.set(id, g.canvas)
  return g.canvas
}
const urls = new Map<string, string>()
function textureIcon(id: string) {
  if (!urls.has(id)) {
    const g = canv(128, 128),
      type = Number(id.slice(4))
    if (id.startsWith('rail')) {
      g.translate(10, 60)
      g.scale(1.65, 1.65)
      fence(g, type, 0)
    } else g.drawImage(tile(type), 0, 32, 128, 64)
    urls.set(id, g.canvas.toDataURL())
  }
  return urls.get(id)!
}

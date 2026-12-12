import type { Catalog } from './catalog.ts'
export type Point = { x: number; y: number }
export type Job = { item: string; at: number; end: number }
export type Piece = Point & {
  uid: number
  id: string
  dir?: number
  start?: number
  end?: number
  wilt?: number
  crop?: string
  planted?: boolean
  since?: number
  used?: boolean
  queue?: Job[]
  upgrade?: number
  paid?: number
}
export const iso = (x: number, y: number) => ({ x: (x - y) * 64, y: (x + y) * 32 })
export const grid = (x: number, y: number) => ({ x: x / 128 + y / 64, y: y / 64 - x / 128 })
export function dimensions(o: Piece, c: Catalog) {
  const { w = 1, h = 1, cat } = c[o.id] || {}
  if (cat === 'fence') return o.dir ? [0, 1] : [1, 0]
  return o.dir ? [h, w] : [w, h]
}
export const key = (x: number, y: number) => x + ',' + y
export const edge = (x: number, y: number, d = 0) => key(x, y) + '/' + d
export class Board {
  size: number
  cells = new Map<string, Piece>()
  edges = new Map<string, Piece>()
  c: Catalog
  constructor(size: number, pieces: Piece[], c: Catalog) {
    this.size = size
    this.c = c
    for (const o of pieces) this.put(o)
  }
  get(x: number, y: number) {
    return this.cells.get(key(x, y))
  }
  put(o: Piece) {
    const [w, h] = dimensions(o, this.c)
    if (!w || !h) this.edges.set(edge(o.x, o.y, o.dir), o)
    else
      for (let x = o.x; x < o.x + w; x++) for (let y = o.y; y < o.y + h; y++) this.cells.set(key(x, y), o)
  }
  fits(o: Piece) {
    const [w, h] = dimensions(o, this.c),
      { x, y } = o
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < 0 ||
      y < 0 ||
      x + w > this.size ||
      y + h > this.size
    )
      return false
    if (!w || !h) {
      const a = this.get(x, y),
        b = this.get(x - h, y - w)
      return !this.edges.has(edge(x, y, o.dir)) && (!a || a !== b)
    }
    for (let i = x; i < x + w; i++)
      for (let j = y; j < y + h; j++) {
        if (
          this.get(i, j) ||
          (i > x && this.edges.has(edge(i, j, 1))) ||
          (j > y && this.edges.has(edge(i, j, 0)))
        )
          return false
      }
    return true
  }
}
// Resolve whole rectangular footprints before painting. Only compare overlapping screen intervals.
export function depth(pieces: Piece[], c: Catalog) {
  const parts = pieces
    .map((o) => {
      const [w, h] = dimensions(o, c)
      return {
        o,
        x: o.x,
        y: o.y,
        r: o.x + w,
        b: o.y + h,
        l: o.x - o.y - h,
        u: o.x - o.y + w,
        n: 0,
        next: [] as number[],
      }
    })
    .sort((a, b) => a.l - b.l)
  for (let i = 0; i < parts.length; i++) {
    let a = parts[i]
    for (let j = i + 1; j < parts.length && parts[j].l < a.u; j++) {
      let b = parts[j]
      if (a.r <= b.x || a.b <= b.y) {
        a.next.push(j)
        b.n++
      } else if (b.r <= a.x || b.b <= a.y) {
        b.next.push(i)
        a.n++
      }
    }
  }
  let q: number[] = [],
    out: Piece[] = []
  parts.forEach((v, i) => {
    if (!v.n) q.push(i)
  })
  for (const i of q) {
    const a = parts[i]
    out.push(a.o)
    for (const j of a.next) if (--parts[j].n === 0) q.push(j)
  }
  return out.concat(parts.filter((v) => v.n).map((v) => v.o))
}
export function line(a: Point, b: Point, rect = false) {
  const out: Point[] = [],
    n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1)
  if (rect) {
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++)
      for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) out.push({ x, y })
  } else
    for (let i = 0; i <= n; i++)
      out.push({ x: Math.round(a.x + ((b.x - a.x) * i) / n), y: Math.round(a.y + ((b.y - a.y) * i) / n) })
  return out
}
export function fenceLine(a: Point, b: Point) {
  let x = a.x,
    y = a.y
  const out: (Point & { dir: number })[] = []
  while (x !== b.x || y !== b.y) {
    let dir = Number(Math.abs(x - b.x) < Math.abs(y - b.y)),
      dx = dir ? 0 : Math.sign(b.x - x),
      dy = dir ? Math.sign(b.y - y) : 0
    out.push({ x: Math.min(x, x + dx), y: Math.min(y, y + dy), dir })
    x += dx
    y += dy
  }
  return out
}

import { goods } from './catalog.ts'
import type { Catalog } from './catalog.ts'
import type { Farm } from './farm.ts'
export const used = (f: Farm) => Object.values(f.stock).reduce((a, b) => a + b, 0) + f.stored.length
export const cut = (v: number) => Math.ceil(v * 0.25)
export function value(c: Catalog, id: string) {
  const v = goods(c, id).sale
  return c[id] ? v - cut(v) : v
}
export function storeGift(f: Farm, id: string) {
  f.stored.push({ id, uid: ++f.seq, x: 0, y: 0, paid: 0 })
  if (!f.found.includes(id)) f.found.push(id)
}

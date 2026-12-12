import type { Piece } from './space.ts'
export function status(o: Piece, t: number) {
  if (o.queue?.length) return o.queue[0].end <= t ? 'Hazır' : 'İşleniyor'
  if (o.wilt && t >= o.wilt) return 'Soldu'
  if (o.end) return t >= o.end ? 'Hazır' : 'Büyüyor'
  if (o.id === 'plot') return o.used ? 'Anız' : 'Sürülmüş'
  return ''
}
export const ready = (o: Piece, t: number) => status(o, t) === 'Hazır'
export function plantStage(o: Piece, t: number) {
  if (o.wilt && t >= o.wilt) return 5
  if (!o.crop) return o.used ? -2 : -1
  let ratio = (t - o.start!) / Math.max(1, o.end! - o.start!)
  return ratio >= 1 ? 4 : ratio >= 0.68 ? 3 : ratio >= 0.38 ? 2 : ratio >= 0.12 ? 1 : 0
}

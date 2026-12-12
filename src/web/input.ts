import type { Scene } from './scene.ts'
import type { Point } from '../game/space.ts'
type Handler = (p: Point, s: Point, drag: boolean) => void
export function controls(
  scene: Scene,
  paint: () => boolean,
  begin: Handler,
  move: Handler,
  end: Handler,
  cancel: () => void,
  hover: (s: Point) => void,
) {
  const canvas = scene.canvas,
    points = new Map<number, Point>()
  let start: Point,
    prev: Point,
    drag = false,
    pinch = false
  function pos(e: PointerEvent) {
    return { x: e.clientX, y: e.clientY }
  }
  const grid = (s: Point) => scene.cell(s.x, s.y)
  const distance = () => {
    const [a, b] = Array.from(points.values())
    return Math.hypot(a.x - b.x, a.y - b.y) || 1
  }
  let gap = 1
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    const s = pos(e)
    points.set(e.pointerId, s)
    if (points.size > 1) {
      pinch = true
      gap = distance()
      cancel()
      return
    }
    start = prev = s
    drag = false
    begin(grid(s), s, false)
  }
  canvas.onpointermove = (e) => {
    const s = pos(e)
    if (!points.has(e.pointerId)) {
      if (!points.size && e.pointerType === 'mouse') hover(s)
      return
    }
    points.set(e.pointerId, s)
    if (pinch) {
      if (points.size === 2) {
        const [a, b] = Array.from(points.values())
        const d = distance()
        scene.zoom(d / gap, (a.x + b.x) / 2, (a.y + b.y) / 2)
        gap = d
      }
      return
    }
    if (Math.hypot(s.x - start.x, s.y - start.y) > 6) drag = true
    if (!drag) return
    if (paint()) move(grid(s), s, true)
    else {
      scene.cx -= (s.x - prev.x) / scene.z
      scene.cy -= (s.y - prev.y) / scene.z
      scene.limit()
    }
    prev = s
  }
  canvas.onpointerup = (e) => {
    if (!points.delete(e.pointerId)) return
    if (pinch) {
      if (!points.size) pinch = false
      return
    }
    let s = pos(e)
    if (!drag || paint()) end(grid(s), s, drag)
  }
  canvas.onpointercancel = () => {
    points.clear()
    pinch = false
    cancel()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    scene.zoom(Math.exp(-e.deltaY * 0.00135), e.clientX, e.clientY)
  }
}

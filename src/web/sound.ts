let ctx: AudioContext | undefined,
  beat = 0
export const audio = {
  music: Number(localStorage.getItem('yonca-music') ?? 0),
  fx: Number(localStorage.getItem('yonca-fx') ?? 0.25),
}
function note(hz: number, length: number, delay: number, gain: number, stop?: number) {
  if (!ctx || !gain) return
  const node = ctx.createOscillator(),
    amp = ctx.createGain(),
    at = ctx.currentTime + delay
  node.frequency.setValueAtTime(hz, at)
  if (stop) node.frequency.exponentialRampToValueAtTime(stop, at + length)
  amp.gain.setValueAtTime(0.0001, at)
  amp.gain.linearRampToValueAtTime(gain * 0.24, at + 0.012)
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
  node.connect(amp).connect(ctx.destination)
  node.start(at)
  node.stop(at + length)
}
export function sound(kind: string) {
  try {
    if (!ctx) ctx = new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    return
  }
  const fx = audio.fx
  if (kind === 'click') note(600, 0.09, 0, fx * 0.4, 350)
  else if (kind === 'plow' || kind === 'buy') {
    note(177, 0.19, 0, fx, 65)
    note(125, 0.12, 0.1, fx, 55)
  } else if (kind === 'feed') {
    note(490, 0.14, 0, fx, 680)
    note(620, 0.18, 0.14, fx, 330)
  } else
    (kind === 'level'
      ? [392, 494, 587, 784, 988]
      : kind === 'seed'
        ? [280, 480]
        : [587, 784, 988]
    ).forEach((hz, i) => note(hz, 0.52, i * 0.105, fx * 0.7))
}
setInterval(() => {
  if (!ctx || document.hidden || !audio.music) return
  const seq = [
    392, 494, 587, 494, 659, 587, 494, 392, 440, 523, 659, 784, 659, 523, 440, 349, 330, 392, 494, 587,
    659, 494, 392, 330, 294, 370, 440, 554, 587, 494, 440, 370,
  ]
  note(seq[beat % 32], 1.18, 0, audio.music * 0.37)
  if (beat % 4 === 0)
    note([98, 98, 110, 110, 82, 82, 73, 73][Math.floor((beat % 32) / 4)], 2, 0, audio.music * 0.5)
  if (beat % 39 === 20) {
    note(1700, 0.2, 0.1, audio.music * 0.14, 3000)
    note(2300, 0.22, 0.34, audio.music * 0.14, 1600)
  }
  beat++
}, 445)
// Wind and little animal calls are synthesized locally. No audio files or remote requests.
function wind() {
  if (!ctx || !audio.music) return
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
    data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  source.buffer = buf
  const t = ctx.currentTime
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(330, t)
  filter.frequency.linearRampToValueAtTime(790, t + 2)
  filter.frequency.linearRampToValueAtTime(275, t + 4)
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(audio.music * 0.065, t + 1.9)
  gain.gain.linearRampToValueAtTime(0, t + 4)
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start()
}
setInterval(() => {
  if (!document.hidden) wind()
}, 13800)
export function animalCall(id: string) {
  const k = +id.slice(1),
    v = audio.fx * 0.46
  if ([0, 4, 5, 6].includes(k)) {
    for (let i = 0; i < 3; i++) note(640 - k * 30, 0.1 + i * 0.04, i * 0.13, v, 310 - k * 22)
  } else if ([1, 2, 3, 7, 8].includes(k)) {
    const hz = k === 1 ? 106 : k === 8 ? 240 : 185
    note(hz, 0.53, 0, v, hz * 1.18)
    note(hz * 2, 0.57, 0.02, v * 0.35, hz * 2.36)
    note(hz * 1.18, 0.34, 0.49, v, hz * 0.83)
  } else if (k === 10) {
    note(217, 0.44, 0, v * 0.54, 332)
    note(221, 0.47, 0, v * 0.36, 320)
  } else note(970, 0.13, 0, v * 0.28, 760)
}

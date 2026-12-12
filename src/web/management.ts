import { stamp, shape } from './assets.ts'
import { progress } from '../game/catalog.ts'
import type { Catalog, Rules, Item, Tuning } from '../game/catalog.ts'
import type { Scene } from './scene.ts'
type Tools = {
  api: (path: string, data: any) => Promise<any>
  modal: (title: string, html: string, id: string, big: boolean) => void
  notice: (s: string) => void
  close: () => void
  sync: () => Promise<void>
  state: () => { c: Catalog; rules: Rules }
  escape: (value: unknown) => string
  scene: Scene
}
const byId = (id: string) => document.getElementById(id)!
const values = (form: HTMLFormElement) => Object.fromEntries(new FormData(form).entries())
const pick = (id: string, name: string, n: number, min = 0, max = 1000000) =>
  '<label>' +
  name +
  '<input type="number" name="' +
  id +
  '" required min="' +
  min +
  '" max="' +
  max +
  '" value="' +
  n +
  '"></label>'
export function management(op: string, tools: Tools) {
  const { state, modal, notice, escape: e, api, scene } = tools
  const { c, rules } = state()
  const options = (filter: (i: Item) => boolean) =>
    Object.values(c)
      .filter(filter)
      .map((i) => '<option value="' + i.id + '">' + e(i.name) + '</option>')
      .join('')
  async function send(data: any) {
    try {
      let r = await api('admin', { ...data, nonce: crypto.randomUUID() })
      if (r.message) {
        tools.close()
        await tools.sync()
        notice(r.message)
      }
      return r
    } catch (err: any) {
      notice(err.message)
      return null
    }
  }
  function submit(id: string, op: string, other: object = {}) {
    const form = byId(id) as HTMLFormElement
    form.onsubmit = (ev) => {
      ev.preventDefault()
      void send({ op, ...values(form), ...other })
    }
  }
  async function overview(term = '') {
    const res = await send({ op: 'overview', term })
    if (!res) return
    modal(
      'Çiftlik yönetimi',
      '<div class="wrap"><button id="users">Oyuncular</button><button id="balance">Katalog</button><button id="ann">Duyuru ve görev</button></div><div id="content"></div>',
      'admin',
      true,
    )
    const content = byId('content')
    byId('users').onclick = () => {
      content.innerHTML =
        '<h3>Son 24 saat</h3><p>' +
        res.metrics.requests +
        ' kayıt · İşlem öncesi süre ' +
        (res.metrics.latency ?? 0) +
        ' ms · Net ' +
        (res.metrics.net || 0) +
        ' altın</p><form id="find"><input name="term" placeholder="Oyuncu adı" value="' +
        e(term) +
        '"><button>Ara</button></form>' +
        res.players
          .map(
            (u: any, j: number) =>
              '<div class="row"><div class="flex">' +
              e(u.name) +
              ' · ' +
              e(u.farm) +
              '<small>Seviye ' +
              u.level +
              ' · ' +
              u.xp +
              ' XP · ' +
              u.gold +
              ' altın · ' +
              u.harvest +
              ' hasat</small></div><button id="look' +
              j +
              '">İncele</button></div>',
          )
          .join('') +
        '<h3>İşlem geçmişi</h3>' +
        res.log
          .map(
            (l: any) =>
              '<p class="mini">' +
              e(l.subject) +
              ' · ' +
              new Date(l.at).toLocaleString('tr-TR') +
              ' · ' +
              e(l.detail) +
              '</p>',
          )
          .join('')
      byId('find').onsubmit = (ev) => {
        ev.preventDefault()
        void overview(String(values(ev.target as HTMLFormElement).term))
      }
      res.players.forEach(
        (u: any, j: number) =>
          (byId('look' + j).onclick = async () => {
            const r = await send({ op: 'inspect', other: u.id })
            if (!r) return
            const f = r.record.f
            content.innerHTML =
              '<h3>' +
              e(u.name) +
              ' · ' +
              e(u.farm) +
              '</h3><p>' +
              e(u.id) +
              ' · ' +
              f.size +
              ' × ' +
              f.size +
              ' · Sv. ' +
              progress(f.xp).level +
              ' · ' +
              f.gold +
              ' altın · ' +
              f.gems +
              ' elmas</p><form id="gift">' +
              pick('gold', 'Altın hediyesi', 20, 1, 10000) +
              '<button>Gönder</button></form><h3>Yerleşimler</h3><div>' +
              f.pieces
                .map(
                  (o: any) =>
                    e(c[o.id]?.name || c[o.crop]?.name || 'Tarla') + ' (' + o.x + ', ' + o.y + ')',
                )
                .join(' · ') +
              '</div>'
            submit('gift', 'gift', { other: u.id })
          }),
      )
    }
    byId('balance').onclick = () => {
      content.innerHTML =
        '<label>Temel nesne<select id="choice">' +
        options((i) => ['seed', 'building', 'decor'].includes(i.cat)) +
        '</select></label><form id="tune"></form>'
      const choice = byId('choice') as unknown as HTMLSelectElement
      function change() {
        let i = c[choice.value]
        byId('tune').innerHTML =
          '<label>İsim<input name="name" maxlength="32" value="' +
          e(i.name) +
          '"></label><div class="two">' +
          pick('price', 'Altın', i.price, 1) +
          pick('level', 'Seviye', i.level, 1, 100) +
          pick('xp', 'Hasat veya satın alma XP', i.xp, 0, 500) +
          (i.cat === 'seed'
            ? pick('plant', 'Ekim XP', i.plant) +
              pick('minutes', 'Dakika', i.minutes, 1) +
              pick('sale', 'Toplam değer', i.sale, 1)
            : pick('w', 'Yeni nesnenin eni', i.w, 1, 8) + pick('h', 'Yeni nesnenin boyu', i.h, 1, 8)) +
          '<label>Yeni üründe mevsim<select name="season"><option value="">Her zaman</option><option value="0">Kış</option><option value="1">İlkbahar</option><option value="2">Yaz</option><option value="3">Sonbahar</option></select></label></div><label class="inline"><input type="checkbox" name="create"> Yeni nesne olarak ekle</label><small>Mevcut tabanlar korunur. Yeni nesneye atölyeden görsel bağlanabilir.</small><button class="good">Kaydet</button>'
        submit('tune', 'item', { id: i.id })
      }
      choice.onchange = change
      change()
    }
    byId('ann').onclick = () => {
      content.innerHTML =
        '<h3>Duyuru</h3><form id="news"><input maxlength="180" name="text" required><button>Yayımla</button></form><h3>Süreli hasat yarışması</h3><small>Her hasat edilen kare bir puan. Hedefe ulaşan herkes ödül alabilir. Yeni yarışma eskisini sonlandırır.</small><form id="event"><input name="title" placeholder="Görev adı" required>' +
        pick('days', 'Gün', 7, 1, 180) +
        pick('target', 'Hasat hedefi', 25, 1, 10000) +
        pick('prize', 'Altın', 100, 1, 10000) +
        '<button>Etkinliği başlat</button></form>'
      submit('news', 'news')
      submit('event', 'event')
    }
    byId('users').click()
  }
  if (op === 'admin') {
    void overview()
    return
  }
  modal(
    'Görsel atölyesi',
    '<div class="two"><div><select id="asset">' +
      options((i) => !['land', 'road', 'fence'].includes(i.cat)) +
      '</select><canvas id="bench" width="600" height="560"></canvas><input type="file" id="file" accept="image/png,image/webp"><p>Şeffaf PNG veya WebP, en çok 580 KB. Animasyonlarda kareler tek yatay sırada olmalı.</p></div><form id="art"></form></div>',
    'studio',
    true,
  )
  const select = byId('asset') as unknown as HTMLSelectElement,
    form = byId('art') as HTMLFormElement,
    file = byId('file') as HTMLInputElement
  const g = (byId('bench') as HTMLCanvasElement).getContext('2d')!
  let image = '',
    selectedFile = 0
  file.onchange = () => {
    const blob = file.files?.[0]
    if (!blob) return
    if (blob.size > 594000) {
      notice('Dosya en fazla 580 KB olabilir.')
      return
    }
    const current = ++selectedFile
    const reader = new FileReader()
    reader.onload = async () => {
      const url = String(reader.result),
        pic = new Image()
      pic.src = url
      try {
        await pic.decode()
        if (current !== selectedFile) return
        if (
          pic.naturalWidth > 8192 ||
          pic.naturalHeight > 4096 ||
          pic.naturalWidth * pic.naturalHeight > 12582912
        )
          throw Error()
        image = url
      } catch {
        image = ''
        file.value = ''
        notice('Dosya okunamadı veya çözünürlük çok büyük.')
      }
    }
    reader.readAsDataURL(blob)
  }
  function change() {
    const i = c[select.value],
      t = rules.art?.[i.id]
    image = ''
    selectedFile++
    file.value = ''
    const duplicate = ['building', 'decor'].includes(i.cat)
    form.innerHTML =
      '<b>Çakışma tabanı · ' +
      i.w +
      ' × ' +
      i.h +
      '</b>' +
      (duplicate
        ? '<label class="inline"><input type="checkbox" name="create"> Yeni nesne oluştur</label><fieldset id="copy" hidden disabled><label>Yeni ad<input name="name" required maxlength="32"></label><div class="two">' +
          pick('w', 'En', i.w, 1, 8) +
          pick('h', 'Boy', i.h, 1, 8) +
          pick('price', 'Altın', i.price, 1, 100000) +
          pick('level', 'Seviye', i.level, 1, 100) +
          '</div></fieldset>'
        : '') +
      '<small>Mevcut nesnelerin çakışma alanı korunur. Yeni bir bina veya süs için kopya oluşturabilirsin.</small><div class="two">' +
      pick('scale', 'Ölçek %', Math.round((t?.scale ?? 1) * 100), 30, 240) +
      pick('frames', 'Kare', t?.frames ?? 1, 1, 24) +
      pick('x', 'X', t?.x || 0, -200, 200) +
      pick('y', 'Y', t?.y || 0, -200, 200) +
      pick('ax', 'Çapa X %', Math.round((t?.ax ?? 0.5) * 100), 0, 100) +
      pick('ay', 'Çapa Y %', Math.round((t?.ay ?? 1) * 100), 0, 100) +
      pick('layer', 'Katman', t?.layer || 0, -1, 1) +
      '</div><button class="good">Oyuna kaydet</button>'
    const copy = byId('copy') as HTMLFieldSetElement | null
    if (copy)
      form.querySelector<HTMLInputElement>('[name=create]')!.onchange = (ev) => {
        copy.disabled = copy.hidden = !(ev.target as HTMLInputElement).checked
      }
  }
  form.onsubmit = (ev) => {
    ev.preventDefault()
    void send({ op: 'art', id: select.value, image, ...values(form) })
  }
  select.onchange = change
  change()
  function frame(t: number) {
    if (!g.canvas.isConnected) return
    const i = c[select.value],
      v = values(form),
      w = Math.max(1, Math.min(8, +v.w || i.w)),
      h = Math.max(1, Math.min(8, +v.h || i.h))
    let tune: Tuning = {
      src: image || rules.art?.[i.id]?.src,
      scale: +v.scale / 100,
      frames: +v.frames,
      x: +v.x,
      y: +v.y,
      ax: +v.ax / 100,
      ay: +v.ay / 100,
    }
    g.resetTransform()
    g.clearRect(0, 0, 600, 560)
    g.save()
    g.translate(300, 409)
    const z = Math.min(1.45, 500 / ((w + h) * 64))
    g.scale(z, z)
    g.translate((h - w) * 32, -(w + h) * 16)
    shape(
      g,
      [
        [0, 0],
        [64 * w, 32 * w],
        [64 * (w - h), 32 * (w + h)],
        [-64 * h, 32 * h],
      ],
      '#539e3288',
      '#fff97a',
      3,
    )
    g.translate((w - h) * 32, (w + h) * 16)
    const sample = { uid: 0, id: i.id, x: 0, y: 0 }
    const config = scene.rules,
      original = scene.c
    if (v.create) scene.c = { ...original, [i.id]: { ...i, w, h } }
    scene.rules = { art: { [i.id]: tune } }
    if (i.cat === 'seed') stamp(g, i.art, 0, 0, 80, 0, tune, t)
    else scene.object(g, sample, t, { x: 0, y: 0 }, true)
    scene.rules = config
    scene.c = original
    g.restore()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

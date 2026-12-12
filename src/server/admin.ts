import { Store, atom, num, error } from './store.ts'
import type { User } from './store.ts'
import { check, storeGift } from '../game/farm.ts'
import { catalog } from '../game/catalog.ts'
import type { Rules } from '../game/catalog.ts'

export async function admin(db: Store, user: User, p: any, rules: Rules, manager: boolean, dev: boolean) {
  if (!(p.op === 'art' ? dev : manager)) throw error('Yetki gerekli.', 403)
  const audit = (desc: string) =>
    db.sql('INSERT INTO audit(admin,subject,detail,at) VALUES(?,?,?,?)', user.id, p.op, desc, db.t)
  if (p.op === 'overview') {
    await audit('Oyuncu ve ekonomi özeti').run()
    return {
      players: await db.rows(
        'SELECT users.id,name,farm,avatar,flags,verified,xp,level,gold,harvest,updated FROM users JOIN farms ON id=owner WHERE instr(lower(name),lower(?))>0 ORDER BY updated DESC LIMIT 100',
        String(p.term || '').slice(0, 20),
      ),
      metrics: await db
        .sql(
          'SELECT count(*) requests,round(avg(ms),1) latency,sum(delta) net FROM ledger WHERE at>?',
          db.t - 86400000,
        )
        .first(),
      log: await db.rows('SELECT * FROM audit ORDER BY seq DESC LIMIT 20'),
    }
  }
  if (p.op === 'gift') {
    const other = await db.farm(atom(p.other)),
      gift = num(p.gold, 1, 10000)
    if (await db.replay(other.owner, p.nonce)) return { message: 'İşlem daha önce kaydedildi' }
    other.f.gold += gift
    other.f.gifts = ['Yönetimden ' + gift + ' altın', ...other.f.gifts].slice(0, 12)
    await db.save([other], atom(p.nonce, 80), 'admin.gift', gift, [audit(other.owner + ' +' + gift)])
    return { message: 'Gönderildi' }
  }
  if (p.op === 'inspect') {
    const other = await db.farm(atom(p.other))
    await audit(other.owner).run()
    return { record: other }
  }
  const c = catalog(rules),
    changes: D1PreparedStatement[] = []
  if (p.op === 'news') rules.news = atom(p.text, 180)
  else if (p.op === 'event')
    rules.challenge = {
      start: Math.max(db.t, (rules.challenge?.start || 0) + 1),
      title: atom(p.title, 55),
      target: num(p.target, 1, 10000),
      until: db.t + num(p.days, 1, 180) * 86400000,
      prize: num(p.prize, 1, 10000),
    }
  else if (p.op === 'item') {
    const copy = c[atom(p.id)],
      creating = !!p.create
    check(copy && ['seed', 'building', 'decor'].includes(copy.cat), 'Tohum, bina veya süs seç.')
    const id = creating ? 'custom' + crypto.randomUUID().replaceAll('-', '') : copy.id
    let i = {
      ...copy,
      id,
      name: atom(p.name, 32),
      price: num(p.price, 1, 100000),
      level: num(p.level, 1, 100),
      xp: num(p.xp, 0, 500),
    }
    if (i.cat === 'seed') {
      i.product = i.name
      i.sale = num(p.sale, i.price + 2, 1000000)
      i.minutes = num(p.minutes, 1, 43200)
      i.wilt = Math.max(360, i.minutes * 2)
      i.plant = num(p.plant, 0, 100)
    }
    if (creating) {
      if (p.season == null || p.season === '') delete i.season
      else i.season = num(p.season, 0, 3)
      i.w = i.cat === 'seed' ? 1 : num(p.w, 1, 8)
      i.h = i.cat === 'seed' ? 1 : num(p.h, 1, 8)
    }
    ;(rules.items ??= {})[id] = i
  } else if (p.op === 'art') {
    let i = c[atom(p.id)]
    check(i && i.cat !== 'fence' && i.cat !== 'road' && i.cat !== 'land')
    let src = rules.art?.[i.id]?.src
    if (p.create) {
      check(['building', 'decor'].includes(i.cat))
      const id = 'custom' + crypto.randomUUID().replaceAll('-', '')
      i = {
        ...i,
        id,
        name: atom(p.name, 32),
        w: num(p.w, 1, 8),
        h: num(p.h, 1, 8),
        price: num(p.price, 1, 100000),
        level: num(p.level, 1, 100),
      }
      ;(rules.items ??= {})[id] = i
    }
    if (p.image) {
      check(
        typeof p.image === 'string' &&
          p.image.length < 800000 &&
          /^data:image\/(png|webp);base64,(?:iVBORw0KGgo|UklGR)[a-zA-Z0-9+/=]+$/.test(p.image),
        'En fazla 580 KB PNG veya WebP yükle.',
      )
      const key = crypto.randomUUID()
      src = '/api/sprite/' + key
      changes.push(db.sql('INSERT INTO sprites VALUES(?,?,?,?)', key, p.image, user.id, db.t))
    }
    ;(rules.art ??= {})[i.id] = {
      src,
      scale: num(p.scale, 30, 240) / 100,
      x: num(p.x, -200, 200),
      y: num(p.y, -200, 200),
      ax: num(p.ax, 0, 100) / 100,
      ay: num(p.ay, 0, 100) / 100,
      frames: num(p.frames, 1, 24),
      layer: num(p.layer, -1, 1),
    }
  } else throw error('İşlem tanımsız.')
  const json = JSON.stringify(rules)
  check(json.length < 120000)
  await db.db.batch([
    ...changes,
    db.sql("INSERT OR REPLACE INTO settings VALUES('rules',?)", json),
    audit(JSON.stringify({ ...p, image: !!p.image }).slice(0, 450)),
  ])
  return { message: 'Ayarlar kaydedildi' }
}

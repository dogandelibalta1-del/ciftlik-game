import { Store, safe, atom, error } from './store.ts'
import type { Env } from './store.ts'
import { account } from './accounts.ts'
import { apply, check, refresh } from '../game/farm.ts'
import { catalog } from '../game/catalog.ts'
import { directory, social } from './social.ts'
import { admin } from './admin.ts'
declare const __INDEX__: string
declare const __SITES__: boolean
const hosted = typeof __SITES__ !== 'undefined' && __SITES__
function json(data: any, status = 200, cookie?: string) {
  const h = new Headers({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' })
  if (cookie) h.set('Set-Cookie', cookie)
  return Response.json({ ...data, now: Date.now() }, { status, headers: h })
}
async function handle(req: Request, env: Env) {
  const url = new URL(req.url),
    path = url.pathname
  if (hosted && path === '/')
    return new Response(__INDEX__, {
      headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'no-store' },
    })
  if (!path.startsWith('/api/'))
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Bulunamadı', { status: 404 })
  const db = new Store(env.DB, Date.now())
  if (/^\/api\/sprite\/[a-f0-9-]{36}$/.test(path)) {
    const img = await db
      .sql('SELECT image FROM sprites WHERE id=?', path.split('/').pop())
      .first<string>('image')
    if (!img) return json({}, 404)
    return new Response(
      Uint8Array.from(atob(img.split(',')[1]), (c) => c.charCodeAt(0)),
      {
        headers: {
          'Content-Type': img.slice(5, img.indexOf(';')),
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public,max-age=86400,immutable',
        },
      },
    )
  }
  if (
    req.method !== 'POST' ||
    !req.headers.get('content-type')?.startsWith('application/json') ||
    (req.headers.get('origin') &&
      req.headers.get('origin') !== url.origin &&
      !(hosted && req.headers.get('sec-fetch-site') === 'same-origin')) ||
    req.headers.get('sec-fetch-site') === 'cross-site'
  )
    throw error('İstek reddedildi.', 403)
  const max = path === '/api/admin' ? 820000 : 180000
  check(Number(req.headers.get('content-length')) <= max)
  const raw = await req.text()
  check(raw.length <= max)
  let p: any
  try {
    p = JSON.parse(raw)
  } catch {
    throw error('JSON gerekli.')
  }
  check(p && typeof p === 'object' && !Array.isArray(p))
  const action = path.slice(5)
  if (!hosted && ['register', 'login', 'forgot', 'resend', 'verify', 'reset', 'delete'].includes(action))
    await db.limit('ip:' + (req.headers.get('CF-Connecting-IP') || 'local'), 35)
  const auth = await account(db, env, req, action, p, hosted)
  if (auth.response) return json(auth.response, 200, auth.cookie)
  const u = auth.user!
  if (action === 'directory') {
    await db.limit('player:' + u.id, 160)
    return json(await directory(db, u, p))
  }
  const owner =
    hosted &&
    !!env.FARM_OWNER_EMAIL &&
    req.headers.get('oai-authenticated-user-email')?.toLowerCase() === env.FARM_OWNER_EMAIL.toLowerCase()
  const manager = owner || u.id === env.ADMIN_ID,
    dev = owner || u.id === env.DEVELOPER_ID
  if (action === 'admin') {
    await db.limit('player:' + u.id, 160)
    return json(await admin(db, u, p, await db.rules(), manager, dev))
  }
  const [rules, record] = await Promise.all([db.rules(), db.farm(u.id), db.limit('player:' + u.id, 160)])
  refresh(record.f, db.t, rules)
  const state = () => ({ user: safe(u), rev: record.rev, farm: record.f })
  if (action === 'state')
    return json({
      ...state(),
      rules,
      manager,
      dev,
      hosted,
      mail: !!env.LOCAL_CODES || !!(env.MAIL_KEY && env.MAIL_FROM && env.APP_ORIGIN),
    })
  if (action === 'social' && p.op === 'visit') return json(await social(db, u, record, p))
  check(action === 'social' || action === 'act')
  const nonce = atom(p.nonce, 80)
  check(/^[\w-]{12,80}$/.test(nonce))
  if (await db.replay(u.id, nonce))
    return json({ ...state(), replay: true, message: 'İşlem zaten kayıtlı.' })
  if (p.rev !== record.rev) throw error('Yeni kayıt bulundu. Çiftliğin güncellendi.', 409)
  if (action === 'social') return json({ ...(await social(db, u, record, p)), ...state() })
  check(typeof p.op === 'string' && (!p.id || (typeof p.id === 'string' && p.id.length <= 50)))
  const result = apply(record.f, p, db.t, catalog(rules), rules)
  await db.save([record], nonce, p.op, result.delta)
  return json({ ...state(), ...result })
}
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      return await handle(req, env)
    } catch (e: any) {
      if (e.status) return json({ error: e.message }, e.status)
      if (e.constructor === Error && !/D1_|SQLITE|database|constraint|fetch failed/i.test(e.message))
        return json({ error: e.message }, 400)
      console.error('Farm request failed', e?.name, String(e?.message).slice(0, 160))
      return json({ error: 'Kayıt yapılamadı. Tekrar dene.' }, 500)
    }
  },
}

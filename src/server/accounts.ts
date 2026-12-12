import { Store, error, atom, num, safe } from './store.ts'
import type { Env, User } from './store.ts'
import { check } from '../game/farm.ts'
const enc = new TextEncoder()
const hex = (a: ArrayBuffer) =>
  Array.from(new Uint8Array(a), (n) => n.toString(16).padStart(2, '0')).join('')
const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)).buffer)
const hash = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
async function password(s: string, salt = secret()) {
  check(
    typeof s === 'string' && s.length >= 10 && s.length <= 128,
    'Parola 10 ile 128 karakter arasında olmalı.',
  )
  const key = await crypto.subtle.importKey('raw', enc.encode(s), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
    key,
    256,
  )
  return salt + '.' + hex(bits)
}
async function verify(user: User | null, s: string) {
  const candidate = await password(s, user?.password?.split('.')[0])
  let diff = 0
  for (let i = 0; i < candidate.length; i++)
    diff |= candidate.charCodeAt(i) ^ (user?.password?.charCodeAt(i) || 0)
  if (!user || diff) throw error('E-posta veya şifre hatalı.', 401)
  return user
}
function cookie(key: string, seconds?: number) {
  return (
    'yonca_sid=' +
    key +
    '; Path=/; HttpOnly; Secure; SameSite=Lax' +
    (seconds !== undefined ? '; Max-Age=' + seconds : '')
  )
}
export const address = (v: string) => {
  const mail = atom(v, 200).toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail), 'E-posta adresini kontrol et.')
  return mail
}
export function nickname(s: string) {
  const name = atom(s, 20)
  check(
    /^[A-Za-z0-9_çğıöşüÇĞİÖŞÜ]{3,20}$/.test(name),
    'Kullanıcı adı 3–20 harf, rakam veya alt çizgiden oluşmalı.',
  )
  return name
}
export async function account(db: Store, env: Env, req: Request, action: string, p: any, sites: boolean) {
  let sid = await hash(req.headers.get('Cookie')?.match(/(?:^|;\s*)yonca_sid=([a-f\d]{64})/)?.[1] || '')
  let user: User | null = null
  if (sites) {
    const id = req.headers.get('oai-authenticated-user-id')
    if (!id) throw error('Oturum açman gerekiyor.', 401)
    user = await db.sql('SELECT * FROM users WHERE external=?', id).first<User>()
    if (!user) {
      try {
        user = await db.create('Ciftci_' + secret().slice(0, 7), null, null, id, 'Yonca Vadisi')
      } catch {
        user = await db.sql('SELECT * FROM users WHERE external=?', id).first<User>()
      }
    }
  } else {
    const mailer = !!(env.MAIL_KEY && env.MAIL_FROM && env.APP_ORIGIN)
    async function ticket(u: User, purpose: string) {
      const code = secret()
      if (!env.LOCAL_CODES && !mailer) throw error('E-posta hizmeti henüz kurulmamış.', 503)
      await db
        .sql(
          'INSERT OR REPLACE INTO tickets VALUES(?,?,?,?)',
          await hash(code),
          u.id,
          purpose,
          db.t + 1800000,
        )
        .run()
      if (env.LOCAL_CODES) return code
      let url = env.APP_ORIGIN + '/#' + purpose + '=' + code
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.MAIL_KEY },
        body: JSON.stringify({
          from: env.MAIL_FROM,
          to: [u.email],
          subject: 'Yonca Vadisi • ' + (purpose === 'reset' ? 'Şifreni yenile' : 'E-postanı doğrula'),
          text: '30 dakika geçerli bağlantın ' + url,
        }),
      })
      if (!res.ok) throw error('E-posta gönderilemedi.', 503)
    }
    if (['register', 'login', 'forgot'].includes(action)) {
      const email = address(p.email)
      await db.limit('auth:' + (await hash(email)), 8)
      let u = await db.sql('SELECT * FROM users WHERE email=?', email).first<User>()
      if (action === 'forgot') {
        if (!mailer && !env.LOCAL_CODES) throw error('E-posta hizmeti henüz kurulmamış.', 503)
        let local = u ? await ticket(u, 'reset') : undefined
        return { response: { message: 'Kayıtlı adrese yenileme bağlantısı gönderilir.', local } }
      }
      if (action === 'register') {
        const pass = await password(p.password)
        if (u) throw error('Bu bilgilerle hesap açılamadı.')
        try {
          u = await db.create(nickname(p.name), email, pass, null, atom(p.farm, 26))
        } catch {
          throw error('Kullanıcı adı veya e-posta kullanılıyor.')
        }
      } else u = await verify(u, p.password)
      const token = secret(),
        seconds = p.remember ? 2592000 : 86400
      await db.db.batch([
        db.sql('DELETE FROM sessions WHERE digest=?', sid),
        db.sql('INSERT INTO sessions VALUES(?,?,?)', await hash(token), u.id, db.t + seconds * 1000),
      ])
      return { response: { user: safe(u) }, cookie: cookie(token, p.remember ? seconds : undefined) }
    }
    if (action === 'verify' || action === 'reset') {
      const key = await hash(atom(p.code, 100)),
        pw = action === 'reset' ? await password(p.password) : null
      const query = '(SELECT owner FROM tickets WHERE digest=? AND purpose=? AND until_ms>?)'
      const args = [key, action, db.t]
      const list = [
        pw
          ? db.sql('UPDATE users SET password=?,verified=1 WHERE id=' + query, pw, ...args)
          : db.sql('UPDATE users SET verified=1 WHERE id=' + query, ...args),
      ]
      if (pw) list.push(db.sql('DELETE FROM sessions WHERE owner=' + query, ...args))
      list.push(db.sql('DELETE FROM tickets WHERE digest=?', key))
      const r = await db.db.batch(list)
      check(r[0].meta.changes === 1, 'Bağlantı süresi dolmuş veya kullanılmış.')
      return { response: { message: pw ? 'Şifren yenilendi.' : 'E-posta doğrulandı.' } }
    }
    if (action === 'logout') {
      await db.sql('DELETE FROM sessions WHERE digest=?', sid).run()
      return { response: { message: 'Çıkış yaptın.' }, cookie: cookie('', 0) }
    }
    user = await db
      .sql(
        'SELECT users.* FROM users JOIN sessions ON owner=users.id WHERE digest=? AND until_ms>?',
        sid,
        db.t,
      )
      .first<User>()
    if (user && action === 'resend')
      return {
        response: { local: await ticket(user, 'verify'), message: 'Doğrulama bağlantısı gönderildi.' },
      }
    if (user && action === 'delete') {
      await verify(user, p.password)
      await db.sql('DELETE FROM users WHERE id=?', user.id).run()
      return { response: { message: 'Hesap silindi.' }, cookie: cookie('', 0) }
    }
  }
  if (!user) throw error('Önce giriş yap.', 401)
  if (user.flags) throw error('Hesap incelemede.', 403)
  if (action === 'profile') {
    try {
      await db
        .sql(
          'UPDATE users SET name=?,farm=?,avatar=? WHERE id=?',
          nickname(p.name),
          atom(p.farm, 26),
          num(p.avatar, 0, 11),
          user.id,
        )
        .run()
    } catch {
      throw error('Profilini ve kullanıcı adını kontrol et.')
    }
    return { response: { message: 'Profil kaydedildi.' } }
  }
  return { user }
}

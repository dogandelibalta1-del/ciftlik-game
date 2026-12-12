import { level, start, check } from '../game/farm.ts'
import type { Farm } from '../game/farm.ts'
import type { Rules } from '../game/catalog.ts'
export type Env = {
  FARM_OWNER_EMAIL?: string
  DB: D1Database
  ASSETS?: Fetcher
  ADMIN_ID?: string
  DEVELOPER_ID?: string
  MAIL_KEY?: string
  MAIL_FROM?: string
  LOCAL_CODES?: boolean
  APP_ORIGIN?: string
}
export type User = {
  id: string
  name: string
  email?: string
  farm: string
  avatar: number
  password?: string
  verified: number
  flags: number
}
export type RecordF = { owner: string; rev: number; f: Farm }
export const safe = (u: User) => ({
  id: u.id,
  name: u.name,
  farm: u.farm,
  avatar: u.avatar,
  verified: !!u.verified,
})
export const error = (message: string, status = 400) => Object.assign(new Error(message), { status })
export const atom = (s: unknown, max = 40) => {
  check(
    typeof s === 'string' && s.trim().length > 0 && s.length <= max && !/[<>\u0000-\u001f]/.test(s),
    'Geçersiz metin.',
  )
  return s.trim()
}
export const num = (s: unknown, min = 0, max = 1000000) => {
  const n = Number(s)
  check(Number.isSafeInteger(n) && n >= min && n <= max, 'Geçersiz sayı.')
  return n
}
export class Store {
  db: D1Database
  t: number
  constructor(db: D1Database, t: number) {
    this.db = db
    this.t = t
  }
  sql(s: string, ...args: any[]) {
    const st = this.db.prepare(s)
    return args.length ? st.bind(...args) : st
  }
  async rows(s: string, ...args: any[]) {
    return (await this.sql(s, ...args).all()).results
  }
  async farm(id: string): Promise<RecordF> {
    const row = await this.sql('SELECT data,rev FROM farms WHERE owner=?', id).first<{
      data: string
      rev: number
    }>()
    if (!row) throw error('Çiftlik bulunamadı.', 404)
    return { owner: id, rev: row.rev, f: JSON.parse(row.data) }
  }
  async rules(): Promise<Rules> {
    return JSON.parse(
      (await this.sql("SELECT data FROM settings WHERE key='rules'").first<string>('data')) || '{}',
    )
  }
  async create(
    name: string,
    email: string | null,
    password: string | null,
    external: string | null,
    farm: string,
  ) {
    const id = crypto.randomUUID(),
      f = start(this.t)
    await this.db.batch([
      this.sql(
        'INSERT INTO users(id,name,email,password,external,farm,verified,joined) VALUES(?,?,?,?,?,?,?,?)',
        id,
        name,
        email,
        password,
        external,
        farm,
        external ? 1 : 0,
        this.t,
      ),
      this.sql(
        'INSERT INTO farms VALUES(?,0,?,?,1,0,0,?,0,?)',
        id,
        JSON.stringify(f),
        this.t,
        f.week,
        f.gold,
      ),
    ])
    return (await this.sql('SELECT * FROM users WHERE id=?', id).first<User>())!
  }
  async limit(key: string, max: number) {
    let until = (Math.floor(this.t / 60000) + 1) * 60000
    const n = await this.sql(
      'INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN until_ms<=? THEN 1 ELSE count+1 END,until_ms=excluded.until_ms RETURNING count',
      key,
      until,
      this.t,
    ).first<number>('count')
    if (n && n > max) throw error('Biraz bekleyip tekrar dene.', 429)
    if (Math.random() < 0.01)
      await this.db.batch(
        ['limits', 'sessions', 'tickets'].map((table) =>
          this.sql('DELETE FROM ' + table + ' WHERE until_ms<?', this.t),
        ),
      )
  }
  async replay(owner: string, nonce: string) {
    return !!(await this.sql('SELECT rev FROM ledger WHERE owner=? AND nonce=?', owner, nonce).first())
  }
  // Unique owner/revision makes any stale writer abort the entire D1 batch, including social side effects.
  async save(
    changes: RecordF[],
    nonce: string,
    kind: string,
    delta: number,
    extras: D1PreparedStatement[] = [],
  ) {
    const stmts: D1PreparedStatement[] = []
    for (const [i, { f, owner, rev }] of changes.entries()) {
      const data = JSON.stringify(f)
      check(data.length < 1500000, 'Kayıt boyutu sınırına ulaştın.')
      stmts.push(
        this.sql(
          'INSERT INTO ledger VALUES(?,?,?,?,?,?,?)',
          owner,
          i ? crypto.randomUUID() : nonce,
          rev + 1,
          kind,
          i ? (kind === 'gift' ? -delta : 0) : delta,
          this.t,
          Date.now() - this.t,
        ),
        this.sql(
          'UPDATE farms SET data=?,rev=rev+1,updated=?,level=?,xp=?,harvest=?,week=?,made=?,gold=? WHERE owner=? AND rev=?',
          data,
          this.t,
          level(f),
          f.xp,
          f.stats.harvest || 0,
          f.week,
          f.stats.made || 0,
          f.gold,
          owner,
          rev,
        ),
      )
    }
    try {
      await this.db.batch([...stmts, ...extras])
    } catch (e) {
      if (/UNIQUE|constraint/i.test(String(e))) throw error('Kayıt değişti. Çiftliğini yeniliyorum.', 409)
      throw e
    }
    for (let rec of changes) rec.rev++
  }
}

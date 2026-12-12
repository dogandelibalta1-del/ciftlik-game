import { Store, safe, error } from './store.ts'
import type { RecordF, User } from './store.ts'
import { check, count, refresh, earn } from '../game/farm.ts'
import { day, week } from '../game/catalog.ts'
const pairs = '((a=? AND b=?) OR (a=? AND b=?))'
export async function directory(db: Store, u: User, p: any) {
  const id = u.id,
    sort = String(p.sort),
    term = typeof p.term === 'string' ? p.term.slice(0, 20) : ''
  const by: Record<string, string> = {
    level: 'level DESC,xp',
    xp: 'xp',
    harvest: 'harvest',
    likes: 'likes',
    made: 'production',
  }
  const contest = sort === 'contest' ? (await db.rules()).challenge : undefined
  if (sort === 'contest') check(contest && contest.until > db.t, 'Şu anda etkin yarışma yok.')
  const order = contest ? 'score' : Object.hasOwn(by, sort) ? by[sort] : by.xp
  const extra = contest
    ? ", CASE WHEN json_extract(data,'$.campaign')=? THEN coalesce(json_extract(data,'$.stats.event'),0) ELSE 0 END score"
    : ''
  let users = await db.rows(
    `SELECT id,name,farm,avatar,level,xp,harvest,CASE WHEN week=? THEN made ELSE 0 END production,
 (SELECT count(*) FROM ties WHERE b=id AND kind='like') likes${extra}
 FROM users JOIN farms ON users.id=farms.owner WHERE flags=0 AND instr(lower(name),lower(?))>0 AND NOT EXISTS(SELECT 1 FROM ties WHERE kind='block' AND ((a=? AND b=id) OR (b=? AND a=id))) ORDER BY ${order} DESC,id LIMIT 50`,
    week(db.t),
    ...(contest ? [contest.start] : []),
    term,
    id,
    id,
  )
  let ties = await db.rows(
    "SELECT a,b,kind,day,name,farm,avatar FROM ties JOIN users ON users.id=CASE WHEN a=? THEN b ELSE a END WHERE (a=? OR b=?) AND (kind IN ('friend','ask') OR a=?)",
    id,
    id,
    id,
    id,
  )
  return { users, ties }
}
export async function social(db: Store, u: User, self: RecordF, p: any) {
  const a = u.id,
    b = p.other
  check(typeof b === 'string' && b !== a)
  const user = await db.sql('SELECT * FROM users WHERE id=? AND flags=0', b).first<User>()
  if (!user) throw error('Oyuncu bulunamadı.', 404)
  const records = await db.rows('SELECT * FROM ties WHERE ' + pairs, a, b, b, a)
  const has = (k: string, who?: string) => records.some((r) => r.kind === k && (!who || r.a === who))
  check(!has('block') || (p.op === 'unblock' && has('block', a)), 'Bu bağlantı kapalı.')
  const other = await db.farm(b),
    f = other.f,
    me = self.f,
    d = day(db.t)
  refresh(f, db.t)
  refresh(me, db.t)
  const friend = has('friend')
  if (p.op === 'visit')
    return {
      profile: safe(user),
      size: f.size,
      pieces: f.pieces.map(({ paid, ...obj }) => obj),
      friend,
      liked: has('like', a),
    }
  check(u.verified, 'Önce e-postanı doğrula.')
  const q: D1PreparedStatement[] = []
  const add = (k: string) => q.push(db.sql('INSERT OR REPLACE INTO ties VALUES(?,?,?,?)', a, b, k, d))
  const remove = (k: string) =>
    q.push(db.sql('DELETE FROM ties WHERE ' + pairs + ' AND kind=?', a, b, b, a, k))
  let message = ''
  switch (p.op) {
    case 'ask':
      check(!friend && !has('ask'), 'Zaten istek var.')
      add('ask')
      message = 'İstek gönderildi'
      break
    case 'accept':
    case 'reject':
      check(has('ask', b) && !friend)
      remove('ask')
      if (p.op === 'accept') {
        add('friend')
        count(f, 'friends')
        count(me, 'friends')
        message = 'Artık komşusunuz'
      } else message = 'İstek reddedildi'
      break
    case 'block':
      q.push(db.sql('DELETE FROM ties WHERE ' + pairs, a, b, b, a))
      if (friend) {
        count(me, 'friends', -1)
        count(f, 'friends', -1)
      }
      add('block')
      message = 'Oyuncu engellendi'
      break
    case 'unblock':
      check(has('block', a))
      remove('block')
      message = 'Engel kaldırıldı'
      break
    case 'like':
      check(!has('like', a), 'Zaten beğendin.')
      add('like')
      message = 'Çiftliği beğendin'
      break
    case 'gift':
    case 'water': {
      check(friend, 'Önce komşu olmalısınız.')
      check(!records.some((r) => r.kind === p.op && r.a === a && r.day === d), 'Bugün zaten yaptın.')
      if (p.op === 'gift') {
        check((me.stats.given || 0) < 5 && (f.stats.received || 0) < 5, 'Günlük hediye sınırı doldu.')
        check(me.gold >= 15, 'Hediye için 15 altın gerekiyor.')
        me.gold -= 15
        f.gold += 15
        count(me, 'given')
        count(f, 'received')
        f.gifts = [u.name + ' sana 15 altın gönderdi.', ...f.gifts].slice(0, 12)
        message = '15 altın gönderdin'
      } else {
        const plot = f.pieces.find((v) => v.crop && v.end! > db.t && (!p.uid || v.uid === p.uid))
        check(plot, 'Sulamaya uygun ürün yok.')
        check((me.stats.help || 0) < 5 && (f.stats.watered || 0) < 5, 'Günlük sınır doldu.')
        plot.end = Math.max(db.t, plot.end! - Math.ceil((plot.end! - db.t) * 0.1))
        count(f, 'watered')
        count(me, 'help')
        earn(me, 3)
        message = 'Kalan süre %10 azaldı'
      }
      add(p.op)
      break
    }
    default:
      throw error('Geçersiz istek.')
  }
  await db.save([self, other], p.nonce, p.op, p.op === 'gift' ? -15 : 0, q)
  return { message }
}

import { day, week, progress } from './catalog.ts'
import type { Rules } from './catalog.ts'
import type { Farm } from './farm.ts'
export function winterHoliday(t: number) {
  const date = day(t),
    md = date.slice(5)
  return md >= '12-20' ? +date.slice(0, 4) + 1 : md <= '01-07' ? +date.slice(0, 4) : 0
}
export const seasonKey = (t: number) =>
  String(
    Math.floor(
      (new Date(t + 10800000).getUTCFullYear() * 12 + new Date(t + 10800000).getUTCMonth() + 1) / 3,
    ),
  )
export function refresh(f: Farm, t: number, rules: Rules = {}) {
  if (winterHoliday(t) !== (f.stats.holidayYear || 0)) {
    f.stats.holidayYear = winterHoliday(t)
    f.stats.newyear = 0
    f.claimed = f.claimed.filter((k) => k !== 'newyear')
  }
  if (f.today !== day(t)) {
    f.today = day(t)
    f.stats.daily = 0
    f.stats.help = 0
    f.stats.given = 0
    f.stats.received = 0
    f.stats.watered = 0
    f.claimed = f.claimed.filter((k) => k !== 'help')
    f.claimed = f.claimed.filter((k) => !k.startsWith('daily'))
  }
  if (f.week !== week(t)) {
    f.week = week(t)
    f.stats.weekly = 0
    f.stats.made = 0
    f.claimed = f.claimed.filter((k) => !k.startsWith('weekly'))
  }
  if (f.season !== seasonKey(t)) {
    f.season = seasonKey(t)
    f.stats.season = 0
    f.claimed = f.claimed.filter((k) => !k.startsWith('festival'))
  }
  if (rules.challenge && f.campaign !== rules.challenge?.start) {
    f.campaign = rules.challenge?.start
    f.stats.event = 0
    f.claimed = f.claimed.filter((k) => !k.startsWith('event'))
  }
}
export const level = (f: Farm) => progress(f.xp).level
export function count(f: Farm, key: string, n = 1) {
  f.stats[key] = (f.stats[key] || 0) + n
}
export function earn(f: Farm, n: number) {
  const prev = level(f)
  f.xp += n
  for (let k = prev + 1; k <= level(f); k++) {
    f.gold += 40 + k * 5
    if (!(k % 5)) f.gems++
  }
}
export const dailyPrizes = [
  '75 altın',
  '12 çilek tohumu',
  '40 XP',
  '150 altın',
  'Gül çalısı',
  '3 elmas',
  'Altın kupa ve 250 altın',
]
export const nextDay = (f: Farm, t: number) => (f.last === day(t - 86400000) ? f.streak % 7 : 0)

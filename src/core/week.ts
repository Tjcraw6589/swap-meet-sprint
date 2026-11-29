// Rent Week: seven mornings in a row. Cash carries over, every morning has a
// target to hit, and a cleared morning lets the player pick one perk. Built on
// the same Run class; perks and hazards only change the RunConfig.

import { Rng } from './rng.ts'
import { DEFAULT_CONFIG, type RunConfig } from './run.ts'
import type { Bot } from './bots.ts'
import { simulateRun } from './sim.ts'

export type PerkId = 'talker' | 'tongue' | 'skin' | 'eye' | 'hot' | 'early' | 'regulars' | 'insurance' | 'landlord'
export type HazardId = 'short' | 'slow' | 'stubborn'

export interface Perk {
  id: PerkId
  name: string
  /** One short line. Must fit a perk card. */
  desc: string
  max: number
}

// tune: every number in this file
export const PERKS: readonly Perk[] = [
  { id: 'talker', name: 'Fast Talker', desc: 'A won haggle cuts 10 points more.', max: 2 },
  { id: 'tongue', name: 'Silver Tongue', desc: 'Haggles work 25% more often.', max: 2 },
  { id: 'skin', name: 'Thick Skin', desc: 'A lost haggle costs half the wait.', max: 1 },
  { id: 'eye', name: 'Quick Eye', desc: 'Clues show up much sooner.', max: 1 },
  { id: 'hot', name: 'Hot Stall', desc: 'Items sell one second sooner.', max: 2 },
  { id: 'early', name: 'Early Bird', desc: 'Every morning is 8 seconds longer.', max: 2 },
  { id: 'regulars', name: 'Regulars', desc: 'Real items sell for 10% more.', max: 3 },
  { id: 'insurance', name: 'Receipt Book', desc: 'A fake pays back 40% of its price.', max: 2 },
  { id: 'landlord', name: 'Friendly Landlord', desc: 'Every target is 12% lower.', max: 2 },
]

export interface Hazard {
  id: HazardId
  name: string
  desc: string
}

export const HAZARDS: readonly Hazard[] = [
  { id: 'short', name: 'Rain Coming', desc: 'The morning is 12 seconds shorter.' },
  { id: 'slow', name: 'Slow Crowd', desc: 'Items take 2 seconds longer to sell.' },
  { id: 'stubborn', name: 'Stubborn Sellers', desc: 'Haggles work a third less often.' },
]

export const WEEK_DAYS = 7
export const WEEK_START_CASH = 50
export const DAY_NAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
/** End the morning with at least this many times the cash it started with. tune */
export const QUOTA_MULT: readonly number[] = [1.5, 2, 3, 4, 6, 9, 12]
/** Mornings (0 based) that come with a hazard. */
export const HAZARD_DAYS: readonly number[] = [2, 4, 5, 6]
export const OFFER_COUNT = 3

export interface DayRecord {
  day: number
  start: number
  end: number
  target: number
  cleared: boolean
}

export type WeekStatus = 'morning' | 'perks' | 'won' | 'lost'

export class Week {
  readonly seed: string
  day = 0
  cash = WEEK_START_CASH
  perks: Partial<Record<PerkId, number>> = {}
  history: DayRecord[] = []
  status: WeekStatus = 'morning'

  constructor(seed: string) {
    this.seed = seed
  }

  level(id: PerkId): number {
    return this.perks[id] ?? 0
  }

  get morningSeed(): string {
    return `${this.seed}-d${this.day}`
  }

  hazardFor(day: number): Hazard | null {
    if (!HAZARD_DAYS.includes(day)) return null
    return new Rng(`${this.seed}/hazard/${day}`).pick(HAZARDS)
  }

  get hazard(): Hazard | null {
    return this.hazardFor(this.day)
  }

  targetFor(day: number, startCash: number): number {
    const slack = Math.pow(0.88, this.level('landlord'))
    return Math.max(startCash + 1, Math.ceil(startCash * QUOTA_MULT[Math.min(day, QUOTA_MULT.length - 1)] * slack))
  }

  /** Cash needed at the end of the current morning. */
  get target(): number {
    return this.targetFor(this.day, this.cash)
  }

  /** The rules for the current morning: perks first, then the day's hazard. */
  config(): RunConfig {
    const c: RunConfig = { ...DEFAULT_CONFIG, startCash: this.cash, minNetWorth: Math.min(DEFAULT_CONFIG.minNetWorth, Math.max(1, this.cash)) }
    c.haggleCut = DEFAULT_CONFIG.haggleCut + 0.1 * this.level('talker')
    c.haggleChanceMult = Math.pow(1.25, this.level('tongue'))
    if (this.level('skin')) c.haggleFailLockMs = DEFAULT_CONFIG.haggleFailLockMs / 2
    if (this.level('eye')) c.clueTimesMs = [0, 300, 600]
    c.holdMs = DEFAULT_CONFIG.holdMs - 1000 * this.level('hot')
    c.durationMs = DEFAULT_CONFIG.durationMs + 8000 * this.level('early')
    c.saleBonus = 0.1 * this.level('regulars')
    c.fakeRefund = 0.4 * this.level('insurance')
    const h = this.hazard
    if (h?.id === 'short') c.durationMs -= 12_000
    if (h?.id === 'slow') c.holdMs += 2000
    if (h?.id === 'stubborn') c.haggleChanceMult *= 2 / 3
    return c
  }

  /** The morning is over with this much cash. */
  finish(cash: number): WeekStatus {
    if (this.status !== 'morning') return this.status
    const target = this.target
    const cleared = cash >= target
    this.history.push({ day: this.day, start: this.cash, end: cash, target, cleared })
    this.cash = cash
    if (!cleared) this.status = 'lost'
    else if (this.day >= WEEK_DAYS - 1) this.status = 'won'
    else this.status = 'perks'
    return this.status
  }

  /** Three different perks to choose from after the current morning. Same seed, same offers. */
  offers(): Perk[] {
    const open = PERKS.filter((p) => this.level(p.id) < p.max)
    return new Rng(`${this.seed}/perks/${this.day}`).shuffle(open).slice(0, OFFER_COUNT)
  }

  /** Take a perk and move to the next morning. */
  pick(id: PerkId): boolean {
    if (this.status !== 'perks') return false
    if (!this.offers().some((p) => p.id === id)) return false
    this.perks[id] = this.level(id) + 1
    this.day++
    this.status = 'morning'
    return true
  }

  /** Mornings cleared so far. */
  get cleared(): number {
    return this.history.filter((d) => d.cleared).length
  }
}

export interface WeekResult {
  seed: string
  status: WeekStatus
  cleared: number
  cash: number
}

/** Plays a whole week with a bot that takes a random perk each time. */
export function simulateWeek(seed: string, bot: Bot): WeekResult {
  const week = new Week(seed)
  const rng = new Rng(`${seed}/picks`)
  while (week.status === 'morning') {
    const r = simulateRun(week.morningSeed, bot, week.config())
    if (week.finish(r.score) === 'perks') week.pick(rng.pick(week.offers()).id)
  }
  return { seed, status: week.status, cleared: week.cleared, cash: week.cash }
}

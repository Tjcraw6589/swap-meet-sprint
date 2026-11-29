// Rent Week: the rules in src/core/week.ts and the flow through the game.

import { describe, it, expect } from 'vitest'
import { Week, PERKS, QUOTA_MULT, WEEK_DAYS, WEEK_START_CASH, simulateWeek } from '../src/core/week.ts'
import { DEFAULT_CONFIG, Run } from '../src/core/run.ts'
import { ClueReaderBot, RandomBot } from '../src/core/bots.ts'
import { Game } from '../src/game/game.ts'
import { amount, money } from '../src/game/money.ts'
import { measure } from '../src/game/font.ts'
import { freshKeepers, SAVE_KEY } from '../src/game/save.ts'
import type { Platform, PlatformStorage } from '../src/platform/types.ts'

function makePlatform(): { platform: Platform; store: Map<string, string>; achieved: string[] } {
  const store = new Map<string, string>([[SAVE_KEY, JSON.stringify({ ...freshKeepers(), guided: true })]])
  const storage: PlatformStorage = { get: (k) => store.get(k) ?? null, set: (k, v) => void store.set(k, v), remove: (k) => void store.delete(k) }
  const achieved: string[] = []
  const platform: Platform = {
    name: 'steam',
    adsEnabled: false,
    ads: { canShowRewarded: () => false, showRewarded: (_p, _r, done) => done?.(), showBreak: (done) => done() },
    storage,
    share: { share: async () => true },
    haptics: { tap: () => {} },
    lifecycle: { ready: () => {}, gameplayStart: () => {}, gameplayStop: () => {}, onVisibility: () => {}, achieve: (id) => void achieved.push(id) },
  }
  return { platform, store, achieved }
}

const hooks = { sfx: () => {}, share: async () => true }

function playOut(g: Game): void {
  for (let i = 0; i < 20_000 && g.screen === 'play'; i++) g.update(10)
}

describe('week rules', () => {
  it('starts on Monday with $50 and a first target of 1.5 times that', () => {
    const w = new Week('t')
    expect(w.day).toBe(0)
    expect(w.cash).toBe(WEEK_START_CASH)
    expect(w.target).toBe(75)
    expect(w.config()).toMatchObject({ ...DEFAULT_CONFIG, startCash: 50 })
  })

  it('has one target per morning and they only go up', () => {
    expect(QUOTA_MULT).toHaveLength(WEEK_DAYS)
    for (let i = 1; i < QUOTA_MULT.length; i++) expect(QUOTA_MULT[i]).toBeGreaterThan(QUOTA_MULT[i - 1])
  })

  it('ends the week when a morning misses its target', () => {
    const w = new Week('t')
    expect(w.finish(74)).toBe('lost')
    expect(w.cleared).toBe(0)
    expect(w.pick('early')).toBe(false)
  })

  it('offers three different perks, the same for the same seed, and applies the pick', () => {
    const a = new Week('same')
    const b = new Week('same')
    expect(a.finish(200)).toBe('perks')
    b.finish(200)
    const offers = a.offers()
    expect(offers).toHaveLength(3)
    expect(new Set(offers.map((p) => p.id)).size).toBe(3)
    expect(b.offers().map((p) => p.id)).toEqual(offers.map((p) => p.id))
    expect(a.pick(offers[0].id)).toBe(true)
    expect(a.day).toBe(1)
    expect(a.level(offers[0].id)).toBe(1)
    expect(a.cash).toBe(200)
    expect(a.target).toBe(Math.ceil(200 * QUOTA_MULT[1] * (offers[0].id === 'landlord' ? 0.88 : 1)))
  })

  it('refuses a perk that was not offered', () => {
    const w = new Week('t2')
    w.finish(500)
    const not = PERKS.find((p) => !w.offers().some((o) => o.id === p.id))!
    expect(w.pick(not.id)).toBe(false)
    expect(w.status).toBe('perks')
  })

  it('never offers a perk past its top level', () => {
    for (let s = 0; s < 40; s++) {
      const w = new Week(`cap-${s}`)
      while (w.status === 'morning') {
        if (w.finish(w.target) !== 'perks') break
        const offers = w.offers()
        for (const o of offers) expect(w.level(o.id)).toBeLessThan(o.max)
        w.pick(offers[0].id)
      }
      expect(w.status).toBe('won')
      for (const p of PERKS) expect(w.level(p.id)).toBeLessThanOrEqual(p.max)
    }
  })

  it('keeps every morning playable whatever perks and hazards stack up', () => {
    for (let s = 0; s < 60; s++) {
      const w = new Week(`cfg-${s}`)
      while (w.status === 'morning') {
        const c = w.config()
        expect(c.durationMs).toBeGreaterThanOrEqual(40_000)
        expect(c.holdMs).toBeGreaterThanOrEqual(2000)
        expect(c.haggleCut).toBeLessThanOrEqual(0.5)
        if (w.finish(w.target * 2) === 'perks') w.pick(w.offers()[s % 3].id)
      }
    }
  })

  it('perk numbers change a morning the way their text says', () => {
    const base = new Run('p', { ...DEFAULT_CONFIG }, { events: false })
    const tongue = new Run('p', { ...DEFAULT_CONFIG, haggleChanceMult: 1.25 }, { events: false })
    expect(tongue.haggleChance).toBeCloseTo(Math.min(0.95, base.haggleChance * 1.25))
    const w = new Week('x')
    w.perks = { hot: 2, early: 1, regulars: 2, insurance: 1, talker: 1, skin: 1, eye: 1 }
    const c = w.config()
    expect(c.holdMs).toBe(2000)
    expect(c.durationMs).toBe(68_000)
    expect(c.saleBonus).toBeCloseTo(0.2)
    expect(c.fakeRefund).toBeCloseTo(0.4)
    expect(c.haggleCut).toBeCloseTo(0.35)
    expect(c.haggleFailLockMs).toBe(600)
    expect(c.clueTimesMs).toEqual([0, 300, 600])
  })

  it('is hard but fair: a sharp player wins about half the time, a random one never', () => {
    const N = 150
    const sharp = Array.from({ length: N }, (_, i) => simulateWeek(`bal-${i}`, new ClueReaderBot({ reactionS: 0.45 })))
    const wins = sharp.filter((r) => r.status === 'won').length / N
    expect(wins).toBeGreaterThan(0.25)
    expect(wins).toBeLessThan(0.7)
    const random = Array.from({ length: N }, (_, i) => simulateWeek(`bal-${i}`, new RandomBot()))
    expect(random.filter((r) => r.status === 'won')).toHaveLength(0)
    expect(random.filter((r) => r.cleared >= 1).length / N).toBeGreaterThan(0.15)
  }, 120_000)
})

describe('week in the game', () => {
  it('goes morning, perk pick, next morning with the cash carried over', () => {
    const { platform, achieved } = makePlatform()
    const g = new Game(platform, hooks)
    g.command('week')
    expect(g.screen).toBe('play')
    expect(g.mode).toBe('week')
    expect(g.weekTarget).toBe(75)
    expect(g.modeLabel).toBe('MON 1 OF 7')
    g.run.cash = 400
    playOut(g)
    expect(g.screen).toBe('perks')
    expect(g.perkOffers).toHaveLength(3)
    g.command('perk0') // too soon after the screen opens: ignored
    expect(g.screen).toBe('perks')
    for (let i = 0; i < 70; i++) g.update(10)
    g.command('perk1')
    expect(g.screen).toBe('play')
    expect(g.week!.day).toBe(1)
    expect(g.run.cash).toBe(400)
    expect(g.weekTarget).toBe(g.week!.target)
    expect(achieved).toContain('WEEK_MONDAY')
  })

  it('ends on the result screen with the week summary when rent is missed, and never offers extra time', () => {
    const { platform, store } = makePlatform()
    const g = new Game(platform, hooks)
    g.command('week')
    playOut(g) // nobody plays: $50 is under the $75 target
    expect(g.screen).toBe('result')
    expect(g.result!.week).toMatchObject({ won: false, cleared: 0, target: 75, lastDay: 0 })
    expect(g.result!.start).toBe(50)
    expect(g.shareText()).toContain('Rent Week')
    const saved = JSON.parse(store.get(SAVE_KEY)!)
    expect(saved.best).toBe(0) // a week never counts as a best single morning
    for (let i = 0; i < 70; i++) g.update(10)
    g.command('again')
    expect(g.mode).toBe('week')
    expect(g.week!.day).toBe(0)
    expect(g.week!.cash).toBe(50)
  })

  it('records a won week', () => {
    const { platform, store, achieved } = makePlatform()
    const g = new Game(platform, hooks)
    g.command('week')
    for (let d = 0; d < WEEK_DAYS; d++) {
      g.run.cash = g.weekTarget! * 3
      g.run.stall = []
      playOut(g)
      if (d < WEEK_DAYS - 1) {
        expect(g.screen).toBe('perks')
        for (let i = 0; i < 70; i++) g.update(10)
        g.command('perk0')
      }
    }
    expect(g.screen).toBe('result')
    expect(g.result!.week!.won).toBe(true)
    const saved = JSON.parse(store.get(SAVE_KEY)!)
    expect(saved.weeksWon).toBe(1)
    expect(saved.weekBestDays).toBe(7)
    expect(achieved).toContain('WEEK_WON')
  })

  it('loads a save from before Rent Week existed', () => {
    const { platform, store } = makePlatform()
    const old = { ...freshKeepers(), guided: true, best: 900 } as Record<string, unknown>
    delete old.weekBestDays
    delete old.weekBestCash
    delete old.weeksWon
    store.set(SAVE_KEY, JSON.stringify(old))
    const g = new Game(platform, hooks)
    expect(g.keepers.best).toBe(900)
    expect(g.keepers.weekBestDays).toBe(0)
    expect(g.keepers.weeksWon).toBe(0)
  })
})

describe('money text', () => {
  it('keeps commas under a million and goes short above it', () => {
    expect(money(999_999)).toBe('$999,999')
    expect(money(1_000_000)).toBe('$1.00M')
    expect(money(12_345_678)).toBe('$12.3M')
    expect(money(987_654_321_000)).toBe('$987B')
    expect(amount(6_641_369_073_827)).toBe('6.64T')
    expect(money(-5)).toBe('minus $5')
  })

  it('never grows wider than a six figure sum, so the top bar always fits', () => {
    const widest = measure('$999,999', 2)
    for (const n of [1e6, 9.99e6, 1e8, 9.99e11, 1e14, 8e15]) expect(measure(money(n), 2)).toBeLessThanOrEqual(widest)
  })

  it('every perk line fits a perk card on the smallest screens', () => {
    for (const p of PERKS) {
      expect(p.desc.length).toBeLessThanOrEqual(36)
      expect(p.name).not.toContain('-')
      expect(p.desc).not.toContain('-')
    }
  })
})

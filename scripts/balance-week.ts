// Prints the Rent Week numbers that live in BALANCE.md.
// Run with: npm run balance:week

import { simulateWeek, WEEK_DAYS, QUOTA_MULT } from '../src/core/week.ts'
import { ClueReaderBot, RandomBot, type Bot } from '../src/core/bots.ts'
import { median } from '../src/core/sim.ts'

const N = 600
const bots: Array<[string, Bot]> = [
  ['Clue reader, reaction 0.2 s', new ClueReaderBot()],
  ['Clue reader, reaction 0.45 s', new ClueReaderBot({ reactionS: 0.45 })],
  ['Clue reader, reaction 0.8 s', new ClueReaderBot({ reactionS: 0.8 })],
  ['Clue reader, reaction 1.3 s', new ClueReaderBot({ reactionS: 1.3 })],
  ['Random bot', new RandomBot()],
]
console.log(`Targets by morning: ${QUOTA_MULT.join(', ')} times the cash the morning starts with. ${N} weeks per bot.`)
for (const [name, bot] of bots) {
  const rs = Array.from({ length: N }, (_, i) => simulateWeek(`wk-${i}`, bot))
  const hist = Array<number>(WEEK_DAYS + 1).fill(0)
  rs.forEach((r) => hist[r.cleared]++)
  const won = rs.filter((r) => r.status === 'won')
  const pct = (n: number) => `${Math.round((n / N) * 100)}%`
  console.log(`* ${name}: wins the week ${pct(won.length)}; mornings cleared 0 to 7: ${hist.map(pct).join(', ')}; median winning cash $${Math.round(median(won.map((r) => r.cash))).toLocaleString('en-US')}.`)
}

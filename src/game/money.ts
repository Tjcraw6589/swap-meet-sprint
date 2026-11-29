// Money as text. One place, so the game, the share text and the card agree.

/** Whole dollars with commas; from a million up, three figures and a letter ($1.23M). */
export function amount(n: number): string {
  const a = Math.abs(Math.round(n))
  if (a < 1_000_000) return a.toLocaleString('en-US')
  const units = ['M', 'B', 'T', 'Q']
  let v = a / 1_000_000
  let u = 0
  while (v >= 1000 && u < units.length - 1) {
    v /= 1000
    u++
  }
  const digits = v >= 100 ? 0 : v >= 10 ? 1 : 2
  const f = Math.pow(10, digits)
  return `${(Math.floor(v * f) / f).toFixed(digits)}${units[u]}`
}

export function money(n: number): string {
  const s = `$${amount(n)}`
  return n < 0 ? `minus ${s}` : s
}

export function signed(n: number): string {
  return n >= 0 ? `+$${amount(n)}` : `$${amount(-n)} lost`
}

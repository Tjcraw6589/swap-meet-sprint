// Builds the steam target and packs it into one self contained HTML file for
// the desktop app in desktop/ (a page opened from disk cannot load module
// files, so the script is inlined). Writes desktop/game/index.html.
// Run with: npm run build:steam

import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

execSync('npx vite build --logLevel warn', { stdio: 'inherit', env: { ...process.env, TARGET: 'steam' } })

const dist = 'dist/steam'
let html = readFileSync(join(dist, 'index.html'), 'utf8')
const tag = html.match(/<script type="module" crossorigin src="\.\/assets\/([^"]+\.js)"><\/script>/)
if (!tag) throw new Error('no module script tag in the steam build')
const js = readFileSync(join(dist, 'assets', tag[1]), 'utf8').replace(/<\/script/gi, '<\\/script')
html = html.replace(tag[0], () => `<script type="module">\n${js}\n</script>`)
const left = readdirSync(join(dist, 'assets')).filter((f) => f !== tag[1])
if (left.length) throw new Error(`more assets than one script: ${left.join(', ')}`)
if (/\s(src|href)="\.?\/?assets\//.test(html)) throw new Error('the steam html still points at an asset file')

mkdirSync('desktop/game', { recursive: true })
writeFileSync('desktop/game/index.html', html)
console.log(`desktop/game/index.html  ${(html.length / 1024).toFixed(1)} KB`)

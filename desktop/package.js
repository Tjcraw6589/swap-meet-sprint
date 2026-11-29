// Packs the desktop app for Windows (or Linux with: node package.js linux).
// Run npm run build:steam in the project root first, so game/index.html exists.
// Output: out/Swap Meet Sprint-win32-x64/ with Swap Meet Sprint.exe inside.
// That folder is what gets uploaded to Steam as the game's content.

const { packager } = require('@electron/packager')
const fs = require('node:fs')
const path = require('node:path')

async function main() {
  const platform = process.argv[2] === 'linux' ? 'linux' : 'win32'
  if (!fs.existsSync(path.join(__dirname, 'game', 'index.html'))) {
    throw new Error('game/index.html is missing. Run "npm run build:steam" in the project root first.')
  }
  const [out] = await packager({
    dir: __dirname,
    name: platform === 'win32' ? 'Swap Meet Sprint' : 'swap-meet-sprint',
    platform,
    arch: 'x64',
    out: path.join(__dirname, 'out'),
    overwrite: true,
    // Steam's library needs its native files outside the archive to load them.
    asar: { unpack: '**/*.{node,dll,so,dylib}' },
    ignore: [/^\/out($|\/)/, /^\/package\.js$/, /^\/steam_appid\.txt$/, /^\/\.gitignore$/],
    appCopyright: 'Bal Tak',
    win32metadata: { CompanyName: 'Bal Tak', FileDescription: 'Swap Meet Sprint', ProductName: 'Swap Meet Sprint' },
  })
  // The game is English only: drop the other interface languages of the shell (about 40 MB).
  const locales = path.join(out, 'locales')
  if (fs.existsSync(locales)) {
    for (const f of fs.readdirSync(locales)) if (f !== 'en-US.pak') fs.rmSync(path.join(locales, f))
  }
  console.log(`Packed: ${out}`)
}

main().catch((e) => {
  console.error(e.message || e)
  process.exit(1)
})

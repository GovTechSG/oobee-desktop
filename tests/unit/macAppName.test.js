// macOS bundle name and bundle ID. No Electron needed:
//   node --test tests/unit/*.test.*
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..', '..')
const forgeSrc = fs.readFileSync(path.join(root, 'forge.config.js'), 'utf8')
const catalogSrc = fs.readFileSync(path.join(root, '.github/workflows/generate-release-catalog.yml'), 'utf8')
const updaterSrc = fs.readFileSync(path.join(root, 'public/electron/updateManager.js'), 'utf8')
const pkg = require(path.join(root, 'package.json'))

test('macOS bundle is WebAssist.app with the Oobee bundle ID kept', () => {
  assert.match(forgeSrc, /const MAC_APP_NAME = "WebAssist";/)
  // Changing the bundle ID makes macOS treat the update as a different app.
  assert.match(forgeSrc, /const MAC_BUNDLE_ID = "com\.electron\.oobee";/)
})

test('productName stays Oobee so the data folders do not move', () => {
  assert.equal(pkg.productName, 'Oobee')
})

test('catalog macAppName passes the updater allowlist', () => {
  const [, source] = updaterSrc.match(/const ASSET_APP_RE = \/(.+)\/;/)
  const assetAppRe = new RegExp(source)
  for (const name of ['WebAssist.app', 'Oobee.app']) assert.ok(assetAppRe.test(name), name)
  assert.match(catalogSrc, /MAC_APP_NAME="WebAssist\.app"/)
  assert.match(catalogSrc, /\\"macAppName\\": \\"\$MAC_APP_NAME\\"/)
})

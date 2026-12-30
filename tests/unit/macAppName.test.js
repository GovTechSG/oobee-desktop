// Packaged app name (WebAssist.app / WebAssist.exe) and macOS bundle ID. No Electron needed:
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
  assert.match(forgeSrc, /const APP_NAME = "WebAssist";/)
  assert.match(forgeSrc, /^\s+name: APP_NAME,$/m)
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

test('Windows installer ships WebAssist.exe and removes the Oobee shortcuts', () => {
  const iss = fs.readFileSync(path.join(root, 'a11y_for_windows.iss'), 'utf8')
  const imageYml = fs.readFileSync(path.join(root, '.github/workflows/image.yml'), 'utf8')
  assert.match(imageYml, /out\\WebAssist-win32-x64/)
  assert.match(iss, /^Source: "WebAssist-win32-x64\\\*"/m)
  const icons = iss.match(/^Name: "\{auto(programs|desktop)\}.*$/gm)
  assert.equal(icons.length, 2)
  for (const line of icons) assert.match(line, /\\Oobee Frontend\\WebAssist\.exe"$/)
  for (const old of ['Oobee Desktop.lnk', 'Oobee Desktop (User).lnk']) {
    assert.ok(iss.includes(`{autoprograms}\\${old}`), old)
    assert.ok(iss.includes(`{autodesktop}\\${old}`), old)
  }
  // Install folders keep the Oobee names; the app finds its backend through them.
  assert.match(iss, /DestDir: "\\\\\?\\\{app\}\\Oobee Frontend"/)
  assert.match(iss, /\{userappdata\}\\Oobee Desktop/)
})

test('release assets are WebAssist-named and the catalog advertises them', () => {
  const imageYml = fs.readFileSync(path.join(root, '.github/workflows/image.yml'), 'utf8')
  assert.match(imageYml, /setup\\WebAssist-setup\.exe/)
  for (const asset of ['webassist-desktop-windows.zip', 'webassist-desktop-macos.zip']) {
    assert.ok(imageYml.includes(asset), asset)
  }
  assert.doesNotMatch(imageYml, /oobee-desktop-(windows|macos)|Oobee-setup\.exe/)
  for (const line of [
    'MAC_ZIP_NAME="webassist-desktop-macos.zip"',
    'WINDOWS_ZIP_NAME="webassist-desktop-windows.zip"',
    'WINDOWS_INSTALLER_NAME="WebAssist-setup.exe"',
    // Pre-rename releases keep their Oobee asset names.
    'MAC_ZIP_NAME="oobee-desktop-macos.zip"',
    'WINDOWS_INSTALLER_NAME="Oobee-setup.exe"',
  ]) assert.ok(catalogSrc.includes(line), line)
  assert.match(catalogSrc, /\\"macZipName\\": \\"\$MAC_ZIP_NAME\\"/)
  assert.match(catalogSrc, /\\"windowsZipName\\": \\"\$WINDOWS_ZIP_NAME\\"/)
  assert.match(catalogSrc, /\\"windowsInstallerName\\": \\"\$WINDOWS_INSTALLER_NAME\\"/)
})

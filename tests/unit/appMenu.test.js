// App menu labels and default report folder. No Electron needed:
//   node --test tests/unit/*.test.*
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('path')
const os = require('os')

const root = path.resolve(__dirname, '..', '..')
const { buildMenuTemplate, DISPLAY_NAME } = require(path.join(root, 'public/electron/appMenu.js'))

test('macOS app menu says WebAssist Desktop for About, Hide and Quit', () => {
  const [appMenu] = buildMenuTemplate('darwin')
  assert.equal(appMenu.label, DISPLAY_NAME)
  const labels = Object.fromEntries(appMenu.submenu.filter((i) => i.role).map((i) => [i.role, i.label]))
  assert.equal(labels.about, 'About WebAssist Desktop')
  assert.equal(labels.hide, 'Hide WebAssist Desktop')
  assert.equal(labels.quit, 'Quit WebAssist Desktop')
})

test('non-macOS menu has no app menu', () => {
  const template = buildMenuTemplate('win32')
  assert.ok(template.every((i) => i.label !== DISPLAY_NAME))
})

test('default report folder for new users is Documents/WebAssist', () => {
  const src = require('node:fs').readFileSync(path.join(root, 'public/electron/constants.js'), 'utf8')
  assert.match(src, /path\.join\(os\.homedir\(\), "Documents", "WebAssist"\)/)
  assert.ok(os.homedir())
})

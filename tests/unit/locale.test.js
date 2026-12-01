// Locale detection. No Electron needed:
//   node --test tests/unit/*.test.*
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('path')
const Module = require('module')
const fs = require('node:fs')
const vm = require('node:vm')

const root = path.resolve(__dirname, '..', '..')

const locale = require(path.join(root, 'public/electron/localeManager.js'))

test('resolveLanguage: Japanese preferred language or regional format → ja', () => {
  assert.equal(locale.resolveLanguage({ preferredLanguages: ['ja-JP', 'en-US'] }), 'ja')
  assert.equal(locale.resolveLanguage({ preferredLanguages: ['ja'] }), 'ja')
  // Windows: English display language but Japanese regional format.
  assert.equal(locale.resolveLanguage({ preferredLanguages: ['en-US'], systemLocale: 'ja-JP' }), 'ja')
  assert.equal(locale.resolveLanguage({ preferredLanguages: [], systemLocale: 'ja_JP' }), 'ja')
})

test('resolveLanguage: everything else → en', () => {
  assert.equal(locale.resolveLanguage({ preferredLanguages: ['en-SG'], systemLocale: 'en-SG' }), 'en')
  // Japanese only as a secondary language does not switch the UI.
  assert.equal(locale.resolveLanguage({ preferredLanguages: ['en-US', 'ja-JP'], systemLocale: 'en-US' }), 'en')
  assert.equal(locale.resolveLanguage({ preferredLanguages: ['jv-ID'] }), 'en') // Javanese, not ja
  assert.equal(locale.resolveLanguage({}), 'en')
  assert.equal(locale.resolveLanguage(), 'en')
})

test('resolveLanguage: override wins and is validated', () => {
  assert.equal(locale.resolveLanguage({ override: 'ja', preferredLanguages: ['en-US'] }), 'ja')
  assert.equal(locale.resolveLanguage({ override: 'en', preferredLanguages: ['ja-JP'] }), 'en')
  assert.equal(locale.resolveLanguage({ override: 'fr', preferredLanguages: ['ja-JP'] }), 'ja')
})

test('scan reports follow the Desktop language for every scan type', () => {
  const filename = path.join(root, 'public/electron/scanManager.js')
  const source = fs.readFileSync(filename, 'utf8')
  const localRequire = Module.createRequire(filename)
  let language
  const getScanOptions = vm.runInNewContext(`${source}\ngetScanOptions`, {
    module: { exports: {} },
    require: (request) => {
      if (request === 'electron' || request === './userDataManager') return {}
      if (request === './constants') return { enginePath: root, getEngineVersion: () => '0.11.28' }
      if (request === './localeManager') return { getUiLanguage: () => language }
      return localRequire(request)
    },
  }, { filename })
  const cases = [
    [{ preferredLanguages: ['ja-JP'] }, 'ja'],
    [{ preferredLanguages: ['en-US'], systemLocale: 'ja-JP' }, 'ja'],
    [{ override: 'ja', preferredLanguages: ['en-US'] }, 'ja'],
    [{ override: 'en', preferredLanguages: ['ja-JP'] }, 'en'],
    [{ preferredLanguages: ['en-US', 'ja-JP'] }, 'en'],
    [{}, 'en'],
  ]
  for (const [settings, expected] of cases) {
    language = locale.resolveLanguage(settings)
    for (const scanType of ['intelligent', 'sitemap', 'website', 'custom', 'local-file']) {
      const options = getScanOptions({ scanType, language: expected === 'ja' ? 'en' : 'ja' })
      assert.equal(options.filter((option) => option === '-n').length, 1)
      assert.equal(options[options.indexOf('-n') + 1], expected)
    }
  }
})

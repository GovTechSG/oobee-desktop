// Report language for scans. No Electron needed:
//   node --test tests/unit/*.test.*
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('path')

const root = path.resolve(__dirname, '..', '..')
const sl = require(path.join(root, 'public/electron/scanLanguage.js'))

test('normaliseLanguage maps ja variants and falls back to en', () => {
  assert.equal(sl.normaliseLanguage('ja'), 'ja')
  assert.equal(sl.normaliseLanguage('ja-JP'), 'ja')
  assert.equal(sl.normaliseLanguage('JA_jp'), 'ja')
  assert.equal(sl.normaliseLanguage('fr'), 'en')
  assert.equal(sl.normaliseLanguage(undefined), 'en')
})

test('compareVersions handles prerelease suffix and invalid input', () => {
  assert.equal(sl.compareVersions('0.11.24', '0.11.24'), 0)
  assert.equal(sl.compareVersions('0.11.23', '0.11.24'), -1)
  assert.equal(sl.compareVersions('0.12.0', '0.11.24'), 1)
  assert.equal(sl.compareVersions('0.11.24-beta.1', '0.11.24'), 0)
  assert.equal(sl.compareVersions(null, '0.11.24'), null)
})

test('-n flag only added for engines that support it', () => {
  assert.deepEqual(sl.getScanLanguageArgs({ language: 'ja', engineVersion: '0.11.28' }), ['-n', 'ja'])
  assert.deepEqual(sl.getScanLanguageArgs({ language: 'en', engineVersion: '1.0.0' }), ['-n', 'en'])
  assert.deepEqual(sl.getScanLanguageArgs({ language: 'ja', engineVersion: '0.11.27' }), [])
  assert.deepEqual(sl.getScanLanguageArgs({ language: 'ja', engineVersion: '0.11.18' }), [])
  assert.deepEqual(sl.getScanLanguageArgs({ language: 'ja', engineVersion: null }), [])
})

test('applyScanLanguageEnv sets OOBEE_LANG without mutating input', () => {
  const base = { A: '1' }
  assert.deepEqual(sl.applyScanLanguageEnv(base, 'ja'), { A: '1', OOBEE_LANG: 'ja' })
  assert.equal(sl.applyScanLanguageEnv(base, 'xx').OOBEE_LANG, 'en')
  assert.deepEqual(base, { A: '1' })
})

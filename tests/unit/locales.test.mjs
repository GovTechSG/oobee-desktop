// Locale file + formatter tests. ESM because src/i18n/format.js is an ES
// module (bundled by react-scripts).   node --test tests/unit/
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'))
const localesDir = path.join(root, 'src/i18n/locales')
const { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } = createRequire(import.meta.url)(
  path.join(root, 'public/electron/localeManager.js'),
)
const locales = Object.fromEntries(
  fs.readdirSync(localesDir).filter((f) => f.endsWith('.json'))
    .map((f) => [path.basename(f, '.json'), readJson(`src/i18n/locales/${f}`)]),
)
const en = locales[DEFAULT_LANGUAGE]
const ja = locales.ja
const translated = Object.entries(locales).filter(([lang]) => lang !== DEFAULT_LANGUAGE)

// format.js uses ESM syntax in a .js file inside a CommonJS package, so load
// it from a temporary .mjs copy.
const loadFormat = async () => {
  const tmp = path.join(fs.mkdtempSync(path.join(root, 'tests', 'unit', '.tmp-')), 'format.mjs')
  fs.copyFileSync(path.join(root, 'src/i18n/format.js'), tmp)
  try {
    return await import(pathToFileURL(tmp).href)
  } finally {
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true })
  }
}
const { formatMessage, translate } = await loadFormat()

const placeholders = (s) => [...s.matchAll(/\{([a-zA-Z][\w.]*)\}/g)].map((m) => m[1]).sort()
const tags = (s) => [...s.matchAll(/<([a-zA-Z]\w*)>/g)].map((m) => m[1]).sort()

test('locale files, SUPPORTED_LANGUAGES and MESSAGES list the same languages', () => {
  const indexSrc = fs.readFileSync(path.join(root, 'src/i18n/index.jsx'), 'utf8')
  const imported = Object.fromEntries(
    [...indexSrc.matchAll(/^import (\w+) from '\.\/locales\/([\w-]+)\.json'/gm)].map((m) => [m[1], m[2]]),
  )
  const messages = /export const MESSAGES = \{([^}]*)\}/.exec(indexSrc)[1]
    .split(',').map((s) => s.trim()).filter(Boolean)
    .map((entry) => { const [key, value = key] = entry.split(':').map((s) => s.trim()); return [key, imported[value]] })
  for (const [key, file] of messages) assert.equal(file, key, `MESSAGES.${key} must import locales/${key}.json`)
  const sorted = (a) => [...a].sort()
  assert.deepEqual(sorted(Object.keys(locales)), sorted(SUPPORTED_LANGUAGES), 'locale files vs SUPPORTED_LANGUAGES')
  assert.deepEqual(sorted(messages.map(([key]) => key)), sorted(SUPPORTED_LANGUAGES), 'MESSAGES vs SUPPORTED_LANGUAGES')
})

for (const [lang, messages] of translated) {
  test(`${lang}.json has exactly the same keys as en.json`, () => {
    const keys = Object.keys(messages)
    assert.deepEqual(Object.keys(en).filter((k) => !(k in messages)), [], `missing in ${lang}.json`)
    assert.deepEqual(keys.filter((k) => !(k in en)), [], 'missing in en.json')
  })

  test(`${lang}.json placeholders and rich-text tags match en.json`, () => {
    for (const key of Object.keys(en)) {
      if (key.startsWith('userForm.invalidName')) continue // literal <> characters
      assert.deepEqual(placeholders(messages[key]), placeholders(en[key]), `placeholders differ: ${key}`)
      assert.deepEqual(tags(messages[key]), tags(en[key]), `tags differ: ${key}`)
    }
  })
}

test('every value is a non-empty string', () => {
  for (const [name, messages] of Object.entries(locales)) {
    for (const [key, value] of Object.entries(messages)) {
      assert.equal(typeof value, 'string', `${name}:${key}`)
      assert.ok(value.trim().length > 0, `${name}:${key} is empty`)
    }
  }
})

test('every t() key used in src exists in en.json', () => {
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
      const p = path.join(dir, d.name)
      return d.isDirectory() ? walk(p) : /\.(jsx?|tsx?)$/.test(d.name) ? [p] : []
    })
  const missing = []
  for (const file of walk(path.join(root, 'src'))) {
    const src = fs.readFileSync(file, 'utf8')
    for (const m of src.matchAll(/\bt\(\s*['"]([\w.-]+)['"]/g)) {
      const key = m[1]
      if (!(key in en) && !(`${key}_one` in en && `${key}_other` in en)) {
        missing.push(`${path.relative(root, file)}: ${key}`)
      }
    }
  }
  assert.deepEqual(missing, [])
})

test('formatMessage: variables, tags and missing values', () => {
  assert.equal(formatMessage('Version {version}', { version: '1.2' }), 'Version 1.2')
  assert.equal(formatMessage('Hi {name}', {}), 'Hi {name}')
  assert.equal(formatMessage('a <b>bold</b> c', {}), 'a bold c')
  const parts = formatMessage('Welcome <b>{name}</b>', { name: 'Ann', b: (inner) => ({ tag: 'b', inner }) })
  assert.deepEqual(parts, ['Welcome ', { tag: 'b', inner: 'Ann' }])
})

test('translate: falls back to English, then to the key; picks plural forms', () => {
  assert.equal(translate(ja, en, 'common.back'), '戻る')
  assert.equal(translate({}, en, 'common.back'), 'Back')
  assert.equal(translate(ja, en, 'does.not.exist'), 'does.not.exist')
  assert.equal(translate(en, en, 'scanning.scannedCount', { count: 1 }), 'Scanned: 1 page')
  assert.equal(translate(en, en, 'scanning.scannedCount', { count: 3 }), 'Scanned: 3 pages')
  assert.equal(translate(ja, en, 'scanning.scannedCount', { count: 3 }), 'スキャン済み: 3 ページ')
})

test('Japanese strings actually contain Japanese text', () => {
  const untranslatedOk = new Set([
    'common.scan', 'scanForm.urlToggle', 'home.poweredBy', 'about.appName',
    'about.licenseDesktop', 'about.licenseCli',
  ])
  const jpRe = /[\u3040-\u30ff\u4e00-\u9fff]/
  const untranslated = Object.keys(ja).filter((k) => !untranslatedOk.has(k) && !jpRe.test(ja[k]))
  assert.deepEqual(untranslated, [])
})

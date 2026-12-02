// Report language for scans started from Oobee Desktop.
//
// The report (HTML, summary PDF, CSV/JSON, axe-core issue text) is generated
// in the same language as the Desktop UI (see localeManager.resolveLanguage).
//
// How it is passed to the engine:
// - OOBEE_LANG is always set on the scan child process. Engines that support
//   i18n read it; older engines ignore unknown env vars, so this is safe for
//   every bundled engine version.
// - The explicit `-n <lang>` flag is added only when the bundled engine is
//   known to support it. Older engines run yargs with strictOptions and abort
//   with "Unknown argument: n", which would break every scan. When the engine
//   version cannot be read, the flag is omitted (OOBEE_LANG still applies).
//
// The engine keeps every stdout marker scanManager.js parses ("Starting
// scan", "Results directory is at", crawling:: lines, …) in English
// regardless of language, so stdout parsing is unaffected.

const {
  SUPPORTED_LANGUAGES: SUPPORTED_REPORT_LANGUAGES,
  DEFAULT_LANGUAGE: DEFAULT_REPORT_LANGUAGE,
} = require('./localeManager')

// First engine release that ships `-n, --lang` (the release that includes oobee#934).
// Bump only if the engine release that contains the feature is different.
const MIN_ENGINE_VERSION_FOR_LANG_FLAG = '0.11.28'

const normaliseLanguage = (lang) => {
  if (typeof lang !== 'string') return DEFAULT_REPORT_LANGUAGE
  const base = lang.trim().toLowerCase().split(/[-_]/)[0]
  return SUPPORTED_REPORT_LANGUAGES.includes(base) ? base : DEFAULT_REPORT_LANGUAGE
}

// Compare dotted numeric versions ("0.11.24", "0.11.24-beta.1"). Returns
// -1 / 0 / 1, or null when either side is not a parseable version.
const compareVersions = (a, b) => {
  const parse = (v) => {
    if (typeof v !== 'string') return null
    const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(v.trim())
    return m ? m.slice(1, 4).map(Number) : null
  }
  const pa = parse(a)
  const pb = parse(b)
  if (!pa || !pb) return null
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1
  }
  return 0
}

const engineSupportsLangFlag = (engineVersion) => {
  const cmp = compareVersions(engineVersion, MIN_ENGINE_VERSION_FOR_LANG_FLAG)
  return cmp !== null && cmp >= 0
}

/** CLI args to append for the report language. */
const getScanLanguageArgs = ({ language, engineVersion }) =>
  engineSupportsLangFlag(engineVersion) ? ['-n', normaliseLanguage(language)] : []

/** Env for the scan child process with OOBEE_LANG set. Does not mutate `env`. */
const applyScanLanguageEnv = (env, language) => ({
  ...env,
  OOBEE_LANG: normaliseLanguage(language),
})

module.exports = {
  SUPPORTED_REPORT_LANGUAGES,
  DEFAULT_REPORT_LANGUAGE,
  MIN_ENGINE_VERSION_FOR_LANG_FLAG,
  normaliseLanguage,
  compareVersions,
  engineSupportsLangFlag,
  getScanLanguageArgs,
  applyScanLanguageEnv,
}

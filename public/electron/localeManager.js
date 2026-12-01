// Resolves the UI language from the OS: the user's first preferred system
// language, or else their regional format, when Oobee Desktop has a
// translation for it. Everything else falls back to English.
//   macOS:   System Settings → General → Language & Region
//            (Preferred Languages + Region / format)
//   Windows: Settings → Time & language → Language & region
//            (Preferred languages list + Regional format)
//
// SUPPORTED_LANGUAGES is the one place to register a language in the main
// process; each entry needs src/i18n/locales/<code>.json and an entry in
// MESSAGES (src/i18n/index.jsx). tests/unit/locales.test.mjs checks all three.
//
// resolveLanguage is pure so it can be unit tested with plain `node --test`;
// anything that touches Electron is loaded lazily.

const SUPPORTED_LANGUAGES = ['en', 'ja']
const DEFAULT_LANGUAGE = 'en'

const baseLanguage = (tag) =>
  typeof tag === 'string' ? tag.trim().toLowerCase().split(/[-_]/)[0] : ''

// English is the default, so only a translated language switches the UI.
// This keeps "English display language + Japanese regional format" in Japanese.
const translatedLanguage = (tag) => {
  const base = baseLanguage(tag)
  return base !== DEFAULT_LANGUAGE && SUPPORTED_LANGUAGES.includes(base) ? base : undefined
}

const resolveLanguage = ({ override, preferredLanguages, systemLocale } = {}) => {
  const overrideBase = baseLanguage(override)
  if (SUPPORTED_LANGUAGES.includes(overrideBase)) return overrideBase
  const firstPreferred = Array.isArray(preferredLanguages) ? preferredLanguages[0] : undefined
  return translatedLanguage(firstPreferred) ?? translatedLanguage(systemLocale) ?? DEFAULT_LANGUAGE
}

const safeCall = (fn, fallback) => {
  try {
    const value = fn()
    return value === undefined || value === null ? fallback : value
  } catch {
    return fallback
  }
}

const readSystemLocale = () => {
  const { app } = require('electron')
  return {
    preferredLanguages: safeCall(() => app.getPreferredSystemLanguages(), []),
    systemLocale: safeCall(() => app.getSystemLocale(), ''),
  }
}

/** The UI language (one of SUPPORTED_LANGUAGES) resolved from the OS. */
const getUiLanguage = () => {
  const { preferredLanguages, systemLocale } = readSystemLocale()
  return resolveLanguage({
    override: process.env.OOBEE_DESKTOP_LANGUAGE,
    preferredLanguages,
    systemLocale,
  })
}

const getLocaleInfo = () => ({ language: getUiLanguage() })

module.exports = {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  resolveLanguage,
  getUiLanguage,
  getLocaleInfo,
}

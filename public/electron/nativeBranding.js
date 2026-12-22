const en = require('../../src/i18n/locales/en.json')
const ja = require('../../src/i18n/locales/ja.json')

// Brand the About panel and About/Hide/Quit labels. Keep the application identity,
// packaging names and profile location used by existing installations.
const applyNativeBranding = ({ app, Menu }, language) => {
  const messages = language === 'ja' ? ja : en
  const t = (key) => messages[key] ?? en[key]

  app.setAboutPanelOptions({ applicationName: t('about.appName') })

  // Keep Electron's existing menu actions, keyboard shortcuts and other menus.
  // Call after the first BrowserWindow creates the default application menu.
  const menu = Menu.getApplicationMenu()
  if (!menu) return
  const labels = {
    about: t('nativeMenu.about'),
    hide: t('nativeMenu.hide'),
    quit: t('nativeMenu.quit'),
  }
  const updateLabels = (items) => {
    for (const item of items) {
      if (labels[item.role]) item.label = labels[item.role]
      if (item.submenu) updateLabels(item.submenu.items)
    }
  }
  updateLabels(menu.items)
  Menu.setApplicationMenu(menu)
}

module.exports = { applyNativeBranding }

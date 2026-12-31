// The user-facing product name. package.json `productName` stays "Oobee" because
// the updater, the app bundle name and the data folders depend on it, so the
// menu labels are set here instead.
const DISPLAY_NAME = 'WebAssist Desktop'

const buildMenuTemplate = (platform = process.platform) => {
  const isMac = platform === 'darwin'
  return [
    ...(isMac
      ? [
          {
            label: DISPLAY_NAME,
            submenu: [
              { role: 'about', label: `About ${DISPLAY_NAME}` },
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide', label: `Hide ${DISPLAY_NAME}` },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit', label: `Quit ${DISPLAY_NAME}` },
            ],
          },
        ]
      : []),
    { role: 'fileMenu' },
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { role: 'windowMenu' },
  ]
}

const setupAppMenu = () => {
  // Required lazily so the template can be unit tested without Electron.
  const { app, Menu } = require('electron')
  app.setAboutPanelOptions({ applicationName: DISPLAY_NAME })
  Menu.setApplicationMenu(Menu.buildFromTemplate(buildMenuTemplate()))
}

module.exports = { DISPLAY_NAME, buildMenuTemplate, setupAppMenu }

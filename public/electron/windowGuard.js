// App windows carry the privileged preload, so only the bundled UI may live in
// them or talk to the main process over IPC.
const { app, ipcMain, shell } = require('electron')
const path = require('path')
const { fileURLToPath } = require('url')
const { indexPath } = require('./constants')
const { consoleLogger } = require('./logs')

const normalise = (p) => {
  const resolved = path.resolve(p)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}
const appIndex = normalise(indexPath)

// Hash routes (HashRouter) and query strings don't change the document.
const isAppUrl = (url) => {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'file:' && normalise(fileURLToPath(parsed)) === appIndex
  } catch (e) {
    return false
  }
}

const isAppFrame = (frame) => !!frame && frame.parent === null && isAppUrl(frame.url)

const openExternalIfWeb = (url) => {
  if (typeof url !== 'string' || url.length === 0 || url.length > 4096) return
  let parsed
  try {
    parsed = new URL(url)
  } catch (e) {
    return
  }
  if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) return
  shell.openExternal(parsed.toString())
}

const rejectSender = (channel, event) =>
  consoleLogger.warn(`Rejected IPC "${channel}" from untrusted frame ${event.senderFrame?.url ?? '(gone)'}`)

// Queried synchronously by preload.js before it exposes window.services; registered
// before the wrapping below so untrusted frames still get an answer.
ipcMain.on('isAppFrame', (event) => {
  event.returnValue = isAppFrame(event.senderFrame)
})

for (const method of ['on', 'once']) {
  const original = ipcMain[method].bind(ipcMain)
  ipcMain[method] = (channel, listener) =>
    original(channel, (event, ...args) => {
      if (!isAppFrame(event.senderFrame)) return rejectSender(channel, event)
      return listener(event, ...args)
    })
}
for (const method of ['handle', 'handleOnce']) {
  const original = ipcMain[method].bind(ipcMain)
  ipcMain[method] = (channel, handler) =>
    original(channel, (event, ...args) => {
      if (!isAppFrame(event.senderFrame)) {
        rejectSender(channel, event)
        throw new Error('Untrusted IPC sender')
      }
      return handler(event, ...args)
    })
}

app.on('web-contents-created', (_event, contents) => {
  const blockForeignNavigation = (event, url) => {
    const target = event.url || url
    if (!isAppUrl(target)) {
      event.preventDefault()
      consoleLogger.warn(`Blocked navigation to ${target}`)
    }
  }
  contents.on('will-navigate', blockForeignNavigation)
  contents.on('will-redirect', blockForeignNavigation)
  contents.on('will-attach-webview', (event) => event.preventDefault())
  contents.setWindowOpenHandler(({ url }) => {
    openExternalIfWeb(url)
    return { action: 'deny' }
  })
})

module.exports = { isAppUrl, isAppFrame, openExternalIfWeb }

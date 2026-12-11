const { contextBridge, ipcRenderer } = require("electron");

const services = {
  getVersionInfo: (callback) => {
    ipcRenderer.on("versionInfo", (event, data) => {
      callback(data);
    });
  },
  restartApp: () => {
    ipcRenderer.send("restartApp");
  },
  checkChromeExistsOnMac: async () => {
    const chromeExists = await ipcRenderer.invoke("checkChromeExistsOnMac");
    return chromeExists;
  },
  startScan: async (scanDetails) => {
    const results = await ipcRenderer.invoke("startScan", scanDetails);
    return results;
  },
  abortScan: async () => {
    await ipcRenderer.invoke("abortScan");
  },

  openReport: (scanId) => {
    ipcRenderer.send("openReport", scanId);
  },
  openResultsFolder: (resultsPath) => {
    ipcRenderer.send("openResultsFolder", resultsPath);
  },
  openUploadFolder: () => {
    ipcRenderer.send("openUploadFolder");
  },
  getEngineVersion: async () => {
    const phEngineVersion = await ipcRenderer.invoke("getEngineVersion");
    return phEngineVersion;
  },
  getLocaleInfo: async () => ipcRenderer.invoke("getLocaleInfo"),
  getResultsFolderPath: async (scanId) => {
    const reportPath = await ipcRenderer.invoke("getResultsFolderPath", scanId);
    return reportPath;
  },
  getUploadFolderPath: async () => {
    const uploadFolderPath = await ipcRenderer.invoke("getUploadFolderPath");
    return uploadFolderPath;
  },
  setExportDir: async () => {
    const exportDir = await ipcRenderer.invoke("setExportDir");
    return exportDir;
  },
  getUserData: async () => {
    const data = await ipcRenderer.invoke("getUserData");
    return data;
  },
  getErrorLog: async (timeOfScan, timeOfError) => {
    const errorLog = await ipcRenderer.invoke(
      "getErrorLog",
      timeOfScan,
      timeOfError
    );
    return errorLog;
  },
  openErrorLog: async () => {
    return await ipcRenderer.invoke("openErrorLog");
  },
  editUserData: async (userData) => {
    ipcRenderer.send("editUserData", userData);
  },
  guiReady: async () => {
    ipcRenderer.send("guiReady");
  },
  appStatus: (callback) => {
    ipcRenderer.on("appStatus", (event, data) => {
      callback(data);
    });
  },
  launchStatus: (callback) => {
    ipcRenderer.on("launchStatus", (event, data) => {
      callback(data);
    });
  },
  scanStarted: (callback) => {
    ipcRenderer.removeAllListeners("scanStarted");
    ipcRenderer.on("scanStarted", () => {
      callback();
    });
  },
  scanningUrl: (callback) => {
    ipcRenderer.removeAllListeners("scanningUrl");
    ipcRenderer.on("scanningUrl", (event, data) => {
      callback(data);
    });
  },
  scanningCompleted: (callback) => {
    ipcRenderer.removeAllListeners("scanningCompleted");
    ipcRenderer.on("scanningCompleted", () => {
      callback();
    });
  },
  generatingReport: (callback) => {
    ipcRenderer.removeAllListeners("generatingReport");
    ipcRenderer.on("generatingReport", () => {
      callback();
    });
  },
  killScan: (callback) => {
    ipcRenderer.removeAllListeners("killScan");
    ipcRenderer.on("killScan", () => {
      callback();
    });
  },
  removeAllScanListeners: () => {
    ipcRenderer.removeAllListeners("scanningUrl");
    ipcRenderer.removeAllListeners("scanningCompleted");
    ipcRenderer.removeAllListeners("generatingReport");
    ipcRenderer.removeAllListeners("killScan");
  },
  userDataExists: (callback) => {
    ipcRenderer.on("userDataExists", (event, data) => {
      callback(data);
    });
  },
  proceedUpdate: (response) => {
    ipcRenderer.send("proceedUpdate", response);
  },
  launchInstaller: (response) => {
    ipcRenderer.send("launchInstaller", response);
  },
  restartAppAfterMacOSFrontendUpdate: (response) => {
    ipcRenderer.send("restartAppAfterMacOSFrontendUpdate", response);
  },
  setUserData: (data) => {
    ipcRenderer.send("userDataReceived", data);
  },
  enableReportDownload: (callback) => {
    ipcRenderer.on("enableReportDownload", () => callback());
  },
  openLink: (url) => {
    ipcRenderer.send("openLink", url);
  },
    selectFile: async (options) => {
      const filePath = await ipcRenderer.invoke("selectFile", options);
      return filePath;
    },
    checkNeedsElevation: async () => ipcRenderer.invoke("checkNeedsElevation"),
    getProxySettings: async () => ipcRenderer.invoke("getProxySettings"),
    setProxySettings: async (proxyValue) => ipcRenderer.invoke("setProxySettings", proxyValue),
    getIncludeProxy: async () => ipcRenderer.invoke("getIncludeProxy"),
    setIncludeProxy: async (includeProxyValue) => ipcRenderer.invoke("setIncludeProxy", includeProxyValue),
  };

// Only the bundled UI gets the bridge; main decides from the frame's real URL.
if (ipcRenderer.sendSync("isAppFrame") === true) {
  contextBridge.exposeInMainWorld("services", services);
}

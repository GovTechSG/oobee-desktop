const path = require("path");
const os = require("os");
const fs = require("fs");
const { silentLogger } = require("./logs.js");
const { execSync } = require("child_process");

const appPath = (() => {
  if (os.platform() === "win32") {
    try {
      // Installed builds run "<install>\Oobee Frontend\WebAssist.exe", so derive the
      // root from the exe, never the launch cwd (which a caller can point at a
      // folder holding a planted "Oobee Backend"). Unpackaged dev/smoke-test runs
      // have no install and use the checkout's parent folder instead.
      const { app } = require("electron");
      const windowsAppParentPath = app.isPackaged
        ? path.join(path.dirname(app.getPath("exe")), "..")
        : path.join(process.cwd(), "..");
      if (
        windowsAppParentPath &&
        fs.existsSync(path.join(windowsAppParentPath, "Oobee Backend"))
      ) {
        return windowsAppParentPath;
      }
    } catch (error) {
      // Do nothing
    }
 
    // Fallback: Check common installation directories
    return fs.existsSync(path.join(process.env.APPDATA, "Oobee Desktop"))
      ? path.join(process.env.APPDATA, "Oobee Desktop")
      : path.join(process.env.PROGRAMFILES, "Oobee Desktop");
  } else {
    // macOS
    return path.join(
      os.homedir(),
      "Library",
      "Application Support",
      "Oobee"
    );
}})();

const releaseUrl =
  "https://api.github.com/repos/GovTechSG/oobee/releases/latest";

const allReleasesUrl = "https://api.github.com/repos/GovTechSG/oobee/releases";

const backendPath = path.join(appPath, "Oobee Backend");
const frontendPath = path.join(appPath, "Oobee Frontend");

const getMacOSExecutablePath = () => {
  let executablePath = require("path").dirname(
    require("electron").app.getPath("exe")
  );

  // Retrieve the path to the executable up to the .app folder
  if (executablePath !== null) {
    executablePath = executablePath.substring(
      0,
      executablePath.lastIndexOf(".app") + 4
    );
  }

  return executablePath;
};
const macOSExecutablePath = getMacOSExecutablePath();

const macOSPrepackageBackend = path.join(process.resourcesPath, "oobee-portable-mac.zip");

const resultsPath =
  os.platform() === "win32"
    ? path.join(process.env.APPDATA, "Oobee")
    : appPath;

const enginePath = path.join(backendPath, "oobee");

const getEngineVersion = () => {
  const enginePackageFile = fs.readFileSync(path.join(enginePath, "package.json"), 'utf8');
  try {
    const enginePackage = JSON.parse(enginePackageFile);
    return enginePackage.version;
  } catch (error) {
    return null;
  }
};

const getFrontendVersion = () => {
  // Directory is only valid for and used by Windows
  if (os.platform() === "win32") {
    return require(path.join(frontendPath, "resources", "app", "package.json"))
      .version;
  } else {
    return appVersion;
  }
};

const appVersion = require(path.join(
  __dirname,
  "..",
  "..",
  "package.json"
)).version;

const preloadPath = path.join(__dirname, "preload.js");

// New installs save reports to Documents/WebAssist. Existing users keep the
// exportDir already saved in their user data, so their reports stay where they are.
const defaultExportDir = path.join(os.homedir(), "Documents", "WebAssist");

const indexPath = path.join(__dirname, "..", "..", "build", "index.html");

// Same location the engine's oobee_shell.sh / oobee_shell_ps.ps1 use. The
// portable backend doesn't ship Playwright browsers (scans use system Chrome
// or Edge), but this must still be a real absolute path: if it's left
// undefined it reaches the engine as the literal string "undefined".
const playwrightBrowsersPath = path.join(backendPath, "ms-playwright");

const getPathVariable = () => {
  if (os.platform() === "win32") {
    const directories = [
      "nodejs-win",
      "oobee\\node_modules\\.bin",
      "jre\\bin",
      "verapdf",
    ];
    return `${directories.map((d) => path.join(backendPath, d)).join(";")};${
      process.env.PATH
    }`;
  } else {
    const directories = [
      `${os.arch() === "arm64" ? "nodejs-mac-arm64" : "nodejs-mac-x64"}/bin`,
      "oobee/node_modules/.bin",
      "jre/bin",
      "verapdf"
    ];
    return `${directories
      .map((d) => path.join(backendPath, d))
      .join(":")}:${
        process.env.PATH
      }`;
  }
};

const scanResultsPath = path.join(resultsPath, "results");

const updateBackupsFolder = path.join(
  appPath,
  "30789f0f-73f5-43bc-93a6-e499e4a20f7a"
);

const userDataFilePath =
  os.platform() === "win32"
    ? path.join(resultsPath, "userData.txt")
    : path.join(appPath, "userData.txt");

const browserTypes = {
  chrome: "chrome",
  edge: "msedge",
  chromium: "chromium",
};

const getDefaultChromeDataDir = () => {
  try {
    let defaultChromeDataDir = null;
    if (os.platform() === "win32") {
      defaultChromeDataDir = path.join(
        os.homedir(),
        "AppData",
        "Local",
        "Google",
        "Chrome",
        "User Data"
      );
    } else if (os.platform() === "darwin") {
      defaultChromeDataDir = path.join(
        os.homedir(),
        "Library",
        "Application Support",
        "Google",
        "Chrome"
      );
    }
    if (defaultChromeDataDir && fs.existsSync(defaultChromeDataDir)) {
      return defaultChromeDataDir;
    } else {
      return null;
    }
  } catch (error) {
    console.error(`Error in getDefaultChromeDataDir(): ${error}`);
  }
};

const macChromeAppPaths = [
  "/Applications/Google Chrome.app",
  path.join(os.homedir(), "Applications", "Google Chrome.app"),
];

const isChromeAppInstalledOnMac = () =>
  os.platform() === "darwin" && macChromeAppPaths.some((p) => fs.existsSync(p));

const getDefaultEdgeDataDir = () => {
  try {
    let defaultEdgeDataDir = null;
    if (os.platform() === "win32") {
      defaultEdgeDataDir = path.join(
        os.homedir(),
        "AppData",
        "Local",
        "Microsoft",
        "Edge",
        "User Data"
      );
    } else if (os.platform() === "darwin") {
      defaultEdgeDataDir = path.join(
        os.homedir(),
        "Library",
        "Application Support",
        "Microsoft Edge"
      );
    }

    if (defaultEdgeDataDir && fs.existsSync(defaultEdgeDataDir)) {
      return defaultEdgeDataDir;
    } else {
      return null;
    }
  } catch (error) {
    console.error(`Error in getDefaultEdgeDataDir(): ${error}`);
  }
};

const isWindows = os.platform() === "win32";
const forbiddenCharactersInDirPath = ['<', '>', ':', '\"', '/', '\\', '|', '?', '*'];
  
const maxLengthForDirName = 80; 

const versionComparator = (ver1, ver2) => {
  // return 1 if ver1 >= ver2, else return -1. Return 0 if either arg is not a
  // usable version string — callers use `=== 1` / `=== -1`, so 0 naturally
  // reads as "no upgrade" and prevents a malformed release catalog from
  // crashing the app with a TypeError on .split().
  if (typeof ver1 !== 'string' || typeof ver2 !== 'string') {
    return 0;
  }
  const splitVer1 = ver1.split('.');
  const splitVer2 = ver2.split('.');
  let idx = 0; 
  while (splitVer1[idx] && splitVer2[idx]) {
    const int1 = parseInt(splitVer1[idx]);
    const int2 = parseInt(splitVer2[idx]);
    if (int1 > int2) {
      return 1; 
    } else if (int1 < int2) {
      return -1;
    }
    idx++;
  }

  if (!splitVer1[idx] && splitVer2[idx]) return -1; 

  return 1;
};

const uploadFolderName = "Upload Files";

const hashPath = path.join(appPath, 'backendHash.txt');

// True only when the Playwright smoke tests (tests/common.js) launch the unpackaged app.
// Packaged builds ignore OOBEE_SMOKE_TEST, so a shipped app cannot use it to turn off telemetry.
const isCITest = () => {
  if (process.env.OOBEE_SMOKE_TEST !== '1') return false;
  try {
    return !require('electron').app.isPackaged;
  } catch {
    return false;
  }
};

module.exports = {
  appPath,
  releaseUrl,
  backendPath,
  frontendPath,
  enginePath,
  getEngineVersion,
  getFrontendVersion,
  appVersion,
  preloadPath,
  indexPath,
  playwrightBrowsersPath,
  getPathVariable,
  scanResultsPath,
  updateBackupsFolder,
  resultsPath,
  userDataFilePath,
  browserTypes,
  macOSExecutablePath,
  defaultExportDir,
  isWindows,
  forbiddenCharactersInDirPath,
  maxLengthForDirName,
  versionComparator,
  uploadFolderName,
  allReleasesUrl,
  macOSPrepackageBackend,
  hashPath,
  isCITest,
  getDefaultChromeDataDir,
  isChromeAppInstalledOnMac,
  getDefaultEdgeDataDir
};

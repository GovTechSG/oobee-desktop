const os = require("os");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Written (and verified) by scripts/fetch-backend-mac.sh.
const macBackendZip = path.join(__dirname, ".backend", "oobee-portable-mac.zip");

const sha256File = (file) =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    fs.createReadStream(file)
      .on("error", reject)
      .on("data", (chunk) => hash.update(chunk))
      .on("end", () => resolve(hash.digest("hex")));
  });

// Runs after extraResource is copied into the staged .app and before it is
// signed, so the check covers the exact bytes that get signed.
const verifyStagedMacBackend = async ({ buildPath }) => {
  const expected = fs.readFileSync(`${macBackendZip}.sha256`, "utf8").trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(expected)) {
    throw new Error(`Invalid backend digest in ${macBackendZip}.sha256`);
  }
  const apps = fs.readdirSync(buildPath).filter((name) => name.endsWith(".app"));
  if (apps.length === 0) throw new Error(`No .app bundle found in ${buildPath}`);
  for (const app of apps) {
    const staged = path.join(buildPath, app, "Contents", "Resources", path.basename(macBackendZip));
    const actual = await sha256File(staged);
    if (actual !== expected) {
      throw new Error(`Backend zip in ${app} does not match the verified download (expected ${expected}, got ${actual})`);
    }
  }
};

module.exports = {
  packagerConfig: {
    icon: 'public/oobee-logo',
    osxUniversal: { // config options for `@electron/universal`
      x64ArchFiles: "*" // replace with any relevant glob pattern
    },
    ...(process.env.APPLE_ID && {
      osxSign: {
        hardenedRuntime: true,
        'gatekeeper-assess': false,
      }, 
      osxNotarize: {
        tool: 'notarytool',
        appleId: process.env.APPLE_ID,
        appleIdPassword: process.env.APPLE_PASSWORD,
        teamId: process.env.APPLE_TEAM_ID
      }
    }),
    ignore: [
      'nodejs-mac-arm64',
      'nodejs-mac-x64',
      'build/electron',
      'build/oobee-logo',
      'errors.txt',
      'tests',
      'Test.md',
      'playwright-report',
      'installer.ps1',
      'a11y_for_windows.iss',
      '.github',
      '^/\\.backend($|/)'
    ],
    ...(os.platform() === 'darwin' && {
      extraResource: [macBackendZip],
      afterCopyExtraResources: [verifyStagedMacBackend],
    })
  },
  rebuildConfig: {
    onlyModules: [],
  },
  makers: [
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin', 'win32']
    },
    {
      name: '@electron-forge/maker-deb',
      config: {},
    },
    {
      name: '@electron-forge/maker-rpm',
      config: {},
    },
  ],
};

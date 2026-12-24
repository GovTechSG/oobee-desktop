const os = require("os");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { FusesPlugin } = require("@electron-forge/plugin-fuses");
const { FuseV1Options, FuseVersion } = require("@electron/fuses");

const MAC_APP_NAME = "WebAssist";
const MAC_BUNDLE_ID = "com.electron.oobee";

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
      // macOS bundle is WebAssist.app (Finder, Dock, menu bar, Cmd-Tab). package.json
      // `productName` stays "Oobee", so app.getName() and the data folders
      // (~/Library/Application Support/Oobee, the backend) do not move. The bundle ID
      // is pinned to the value the Oobee.app builds had: otherwise it would follow the
      // new name, and macOS would treat the update as a different app.
      // No spaces: the updater only accepts `macAppName` values matching ASSET_APP_RE.
      // Windows keeps the Oobee name: image.yml, a11y_for_windows.iss and
      // installer.ps1 expect Oobee-win32-x64.
      name: MAC_APP_NAME,
      appBundleId: MAC_BUNDLE_ID,
      extraResource: [macBackendZip],
      afterCopyExtraResources: [verifyStagedMacBackend],
    })
  },
  rebuildConfig: {
    onlyModules: [],
  },
  // Flipped before signing. The app never re-runs its own binary as Node (the
  // engine is spawned with the bundled node), so these can stay off. The ASAR
  // fuses are left alone because the app is not packaged as an asar.
  plugins: [
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
    }),
  ],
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

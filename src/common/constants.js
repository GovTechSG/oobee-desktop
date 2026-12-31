import boxRightArrow from '../assets/box-arrow-up-right-purple.svg'

// Download from https://github.com/microsoft/playwright/blob/v1.50.1/packages/playwright-core/src/server/deviceDescriptorsSource.json
import deviceDescriptors from './deviceDescriptorsSource.json';

export const scanTypes = {
  'Intelligent crawler': 'intelligent',
  'Sitemap crawler': 'sitemap',
  'Website crawler': 'website',
  'Custom flow': 'custom',
  'Local file': 'localfile',
}

export const viewportTypes = {
  desktop: 'Desktop',
  mobile: 'Mobile',
  specific: 'Specific device...',
  custom: 'Custom width...',
}

export const fileTypes = {
  'Webpages only': 'html-only',
  'PDF files only': 'pdf-only',
  'Both webpages and PDF files': 'all',
}

// key is what will be displayed on the GUI, value is the internal value that Playwright recognises
export const devices = Object.fromEntries(
  Object.entries(deviceDescriptors)
    .filter(([name]) =>
      !name.includes('Edge') && !name.includes('Firefox') && !name.includes('Safari')
    )
    .map(([name, _config]) => {
      let displayName = name;
      if (name.includes('Galaxy')) {
        displayName = `Samsung ${name}`;
      } else if (name.includes('Nexus') || name.includes('Pixel')) {
        displayName = `Google ${name}`;
      }
      return [displayName, name];
    })
);

export const getDefaultAdvancedOptions = () => {
  const deviceOptions = Object.keys(devices)
  return {
    scanType: Object.keys(scanTypes)[0],
    viewport: viewportTypes.desktop,
    fileTypes: Object.keys(fileTypes)[0],
    device: deviceOptions[0],
    viewportWidth: '320',
    maxConcurrency: false,
    includeScreenshots: true,
    includeSubdomains: false,
    followRobots: false,
    customChecks: true,
    wcagAaa: true,
  }
}

// exit codes returned by Oobee cli when there is an error with the URL provided
export const cliErrorCodes = new Set([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23])
export const cliErrorTypes = {
  invalidUrl: 11,
  cannotBeResolved: 12,
  errorStatusReceived: 13,
  systemError: 14,
  notASitemap: 15,
  unauthorisedBasicAuth: 16,
  unauthorised: 16, // alias to match urlCheckStatuses naming
  browserError: 17,
  axiosTimeout: 18,
  notALocalFile: 19,
  notAPdf: 20,
  terminated: 145,
  terminationRequested: 15,
  blockedByClient: 24,
}

// `message` is the English fallback; the UI shows t(`urlCheck.${key}`).
export const urlCheckStatuses = {
  success: { code: 0 },
  invalidUrl: { code: 11, message: 'Invalid URL. Please check and try again.' },
  cannotBeResolved: { code: 12, message: 'URL cannot be accessed. Please verify whether the website exists.' },
  errorStatusReceived: {
    code: 13,
    message: 'Provided URL cannot be accessed. Server responded with an error status code.',
  },
  systemError: { code: 14, message: 'Something went wrong when verifying the URL. Please try again in a few minutes. If this issue persists, please contact the WebAssist team.'},
  notASitemap: { code: 15, message: 'Invalid sitemap URL format. Please enter a valid sitemap URL ending with .XML or .TXT e.g. https://www.example.com/sitemap.xml.' },
  unauthorised: { code: 16, message: 'Login required. Please enter your credentials and try again.' },
  // browserError means engine could not find a browser to run the scan
  browserError: {
    code: 17,
    message:
      'Incompatible browser. Please ensure you are using Chrome or Edge browser.',
  },
  sslProtocolError: { code: 18, message: 'SSL certificate  error. Please check the SSL configuration of your website and try again.' },
  notALocalFile: { code: 19, message: 'Uploaded file format is incorrect. Please upload a HTML, PDF, XML or TXT file.' },
  notAPdf: { code: 20, message: 'URL/file format is incorrect. Please upload a PDF file.' },
  notASupportedDocument: { code: 21, message: 'Uploaded file format is incorrect. Please upload a HTML, PDF, XML or TXT file.' },
  connectionRefused: { code: 22, message: 'Connection refused. Please try again in a few minutes. If this issue persists, please contact the WebAssist team.' },
  timedOut: { code: 23, message: 'Request timed out. Please try again in a few minutes. If this issue persists, please contact the WebAssist team.' },
  blockedByClient: {
    code: 24,
    message:
      'Something went wrong when verifying the URL. If this issue persists, please contact the WebAssist team.',
  },
};

export const errorStates = {
  browserError: 'browserError',
  noPagesScannedError: 'noPagesScannedError',
}

// Link to GovTech's privacy policy. `children` is the (translated) link text.
export const PolicyLink = ({ children }) => (
  <a
    role="link"
    className="link"
    href="#"
    onClick={(e) => {
      handleClickLink(e, 'https://www.tech.gov.sg/privacy/')
    }}
  >
    {children}
    <img className="external-link" src={boxRightArrow} alt=""></img>
  </a>
)

// Display-label translation keys for values whose English label is also the
// internal identifier (see AGENTS.md: keep internal keys English).
export const scanTypeLabelKey = (scanTypeLabel) =>
  scanTypes[scanTypeLabel] ? `scanTypes.${scanTypes[scanTypeLabel]}` : null

export const viewportLabelKey = (viewportLabel) => {
  const entry = Object.entries(viewportTypes).find(([, label]) => label === viewportLabel)
  return entry ? `viewportTypes.${entry[0]}` : null
}

export const fileTypeLabelKey = (fileTypeLabel) =>
  fileTypes[fileTypeLabel] ? `fileTypes.${fileTypes[fileTypeLabel]}` : null

export const urlCheckMessageKey = (statusCode) => {
  const entry = Object.entries(urlCheckStatuses).find(
    ([, status]) => status.code === statusCode && 'message' in status
  )
  return entry ? `urlCheck.${entry[0]}` : null
}

export const installChromeUrl = `https://www.google.com/chrome/?brand=CHBD&brand=CHBD&gclid=CjwKCAjwivemBhBhEiwAJxNWNw4XXX3fa_mPCTmN68msYCUU6zovJt0g4ZCSB5sdYm1icRv-qs2v9RoCmPsQAvD_BwE&gclsrc=aw.ds`

export const handleClickLink = (e, url) => {
  e.preventDefault()
  // Release-notes / announcement HTML is fetched from a remote catalog, so
  // anchor hrefs are not fully trusted. Only allow http/https/mailto here —
  // the main-process ipcMain.on('openLink') handler enforces the same
  // allowlist as a second layer.
  if (typeof url !== 'string' || url.length === 0 || url.length > 4096) return
  let parsed
  try {
    parsed = new URL(url)
  } catch (err) {
    return
  }
  if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) return
  window.services.openLink(parsed.toString())
}

export const versionComparator = (ver1, ver2) => {
  // return 1 if ver1 >= ver2, else return -1
  console.log(ver1, ver2)
  const splitVer1 = ver1.split('.')
  const splitVer2 = ver2.split('.')
  let idx = 0
  while (splitVer1[idx] && splitVer2[idx]) {
    const int1 = parseInt(splitVer1[idx])
    const int2 = parseInt(splitVer2[idx])
    if (int1 > int2) {
      return 1
    } else if (int1 < int2) {
      return -1
    }
    idx++
  }

  if (!splitVer1[idx] && splitVer2[idx]) return -1

  return 1
}

export const urlWithoutAuth = (url) => {
  const parsedUrl = new URL(url)
  parsedUrl.username = ''
  parsedUrl.password = ''
  return parsedUrl
}

# Contributing to Oobee Desktop

Thank you for helping to improve Oobee Desktop. This guide explains how to propose a change from your own copy (fork) of the repository, and how to contribute translations.

Oobee Desktop is the desktop app (Electron + React). Scans and reports are produced by the [Oobee (CLI)](https://github.com/GovTechSG/oobee) engine, so changes to **report** text or scan behaviour belong in that repository. See its [CONTRIBUTING.md](https://github.com/GovTechSG/oobee/blob/master/CONTRIBUTING.md).

## Before you start

- For larger changes, please [open an issue](https://github.com/GovTechSG/oobee-desktop/issues) first so we can agree on the approach.
- Do not include secrets, credentials, internal URLs or scan results from non-public sites in issues, commits or pull requests.
- Security vulnerabilities should not be reported in public issues. Follow [SECURITY.md](./SECURITY.md).

## 1. Fork the repository

1. Sign in to GitHub and open [GovTechSG/oobee-desktop](https://github.com/GovTechSG/oobee-desktop).
2. Click **Fork** (top right) and create the fork under your own account. You now have `https://github.com/<your-username>/oobee-desktop`.
3. Clone your fork and add the original repository as `upstream`:

   ```shell
   git clone https://github.com/<your-username>/oobee-desktop.git
   cd oobee-desktop
   git remote add upstream https://github.com/GovTechSG/oobee-desktop.git
   git remote -v   # origin = your fork, upstream = GovTechSG/oobee-desktop
   ```

   With the [GitHub CLI](https://cli.github.com/), `gh repo fork GovTechSG/oobee-desktop --clone` does all of the above in one step.

## 2. Create a branch

Always branch from the latest `main` of `upstream`:

```shell
git fetch upstream
git checkout -b fix/short-description upstream/main
```

Use a short, descriptive branch name, for example `fix/ja-onboarding-wording` or `feat/new-setting`.

## 3. Make and check your change

```shell
npm ci
npm run build
node --test tests/unit/*.test.*
CI=true DISABLE_ESLINT_PLUGIN=true npx react-scripts test --watchAll=false src
```

- To run the app in development, follow "Run and Debug (Development)" in [README.md](./README.md) (`npm run start`). The dev app needs the Oobee (CLI) backend already installed, as described there.
- If you change `README.md`, update `README.ja.md` in the same pull request, or say in the pull request that a translation is still needed.
- For UI changes, include screenshots in the pull request.

## 4. Commit and push to your fork

```shell
git add <files>
git commit -m "fix: short summary of the change"
git push -u origin fix/short-description
```

Commit messages follow the `type: summary` style used in this repository (`fix:`, `feat:`, `docs:`, `chore:`, …).

## 5. Open a pull request

1. Open your fork on GitHub. A **Compare & pull request** banner appears for the branch you just pushed; click it. (Or go to **Pull requests → New pull request** and choose **compare across forks**.)
2. Check the target: **base repository** `GovTechSG/oobee-desktop`, **base** `main`; **head repository** `<your-username>/oobee-desktop`, **compare** your branch.
3. Write a clear title and description: what changed, why, and how you tested it. Link related issues (for example `Fixes #123`).
4. Leave **Allow edits by maintainers** ticked so we can make small fixes for you.
5. Click **Create pull request**. Respond to review comments by pushing more commits to the same branch; the pull request updates automatically.

With the GitHub CLI: `gh pr create --repo GovTechSG/oobee-desktop --base main`.

### Keeping your branch up to date

```shell
git fetch upstream
git rebase upstream/main
git push --force-with-lease
```

## Translation (i18n) contributions

Oobee Desktop is available in English (`en`) and Japanese (`ja`). Native speakers and accessibility practitioners are very welcome to correct translations: wrong terms, unnatural phrasing, inconsistent wording, typos, or text that is still in English.

### Where the translations are

| File | What it is |
| --- | --- |
| `src/i18n/locales/ja.json` | Japanese app text (all screens, dialogs, labels and messages). Edit this file for Japanese corrections. |
| `src/i18n/locales/en.json` | English app text (the source) |
| `README.ja.md` | Japanese README (keep the same structure as `README.md`) |

Not in this repository:

- **Scan report** text (HTML report, summary PDF, CSV) comes from the Oobee (CLI) engine. Contribute those in [GovTechSG/oobee](https://github.com/GovTechSG/oobee/blob/master/CONTRIBUTING.md) (`src/i18n/locales/ja/`).
- Release notes and announcements are loaded from a remote catalog and are not translated.

### Translation rules

- Change only the **values**, never the keys.
- Keep every `{placeholder}` exactly as in English (for example `{name}`, `{count}`). You may move it within the sentence to fit Japanese word order.
- Keep `<tag>…</tag>` markers (for example `<policy>…</policy>`, `<b>…</b>`). They turn the enclosed text into a link or bold text. You may translate and move the text inside them, but keep the tag names.
- Plurals use `key_one` / `key_other` with `{count}`. Japanese normally uses the same text for both.
- Do not split one sentence across several keys. Word order differs between English and Japanese.
- Keep terms consistent (search `ja.json` for an existing translation before choosing a new one), and keep button labels short.
- If you add a new key in code, add it to **both** `en.json` and `ja.json`.

### Checking a translation

```shell
node --test tests/unit/*.test.*
CI=true DISABLE_ESLINT_PLUGIN=true npx react-scripts test --watchAll=false src/i18n
OOBEE_DESKTOP_LANGUAGE=ja npm run start    # run the dev app in Japanese
```

The app normally follows your OS language; `OOBEE_DESKTOP_LANGUAGE=ja` forces Japanese without changing OS settings. On Windows PowerShell, use `$env:OOBEE_DESKTOP_LANGUAGE="ja"; npm run start`.

`tests/unit/locales.test.mjs` checks that `en.json` and `ja.json` have the same keys, `{placeholders}` and `<tags>`, that every key used in `src` exists, and that no Japanese value is left untranslated.

### Describing a translation pull request

Please list each change in a table so reviewers can check it quickly without reading the JSON diff. For example:

| Key | Current text | Proposed text | Reason |
| --- | --- | --- | --- |
| `onboarding.step5Title` | あなたについて教えてください | … | More natural phrasing |
| `advanced.…` | … | … | Matches the term used in the scan report |
| `urlCheck.…` | … | … | Typo |

Also helpful:

- Screenshots (before / after) of the affected screens.
- For terminology changes, the reference you used, for example the [JIS X 8341-3](https://waic.jp/) / WAIC Japanese translation of WCAG, or the term used in the Oobee report.
- Whether you are a native speaker, and anything you were unsure about.

## Japanese version

A Japanese translation of this guide is available in [CONTRIBUTING.ja.md](./CONTRIBUTING.ja.md) (日本語版).

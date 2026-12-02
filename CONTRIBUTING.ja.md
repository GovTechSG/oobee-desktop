# Oobee Desktop へのコントリビューション

> この文書は [CONTRIBUTING.md](./CONTRIBUTING.md) の日本語訳です。内容に差異がある場合は英語版が優先されます。

Oobee Desktop の改善にご協力いただきありがとうございます。このガイドでは、リポジトリの自分用のコピー（フォーク）から変更を提案する方法と、翻訳に貢献する方法を説明します。

Oobee Desktop はデスクトップアプリ（Electron + React）です。スキャンとレポートは [Oobee (CLI)](https://github.com/GovTechSG/oobee) エンジンが生成するため、**レポート**のテキストやスキャンの動作に関する変更はそちらのリポジトリで行ってください。[CONTRIBUTING.ja.md](https://github.com/GovTechSG/oobee/blob/master/CONTRIBUTING.ja.md) を参照してください。

## はじめに

- 大きな変更を行う場合は、方針を相談するため、先に [Issue を作成](https://github.com/GovTechSG/oobee-desktop/issues)してください。
- Issue、コミット、プルリクエストに、秘密情報、認証情報、社内 URL、非公開サイトのスキャン結果を含めないでください。
- セキュリティ上の脆弱性は公開の Issue で報告しないでください。[SECURITY.md](./SECURITY.md) の手順に従ってください。

## 1. リポジトリをフォークする

1. GitHub にサインインし、[GovTechSG/oobee-desktop](https://github.com/GovTechSG/oobee-desktop) を開きます。
2. 右上の **Fork** をクリックし、自分のアカウントにフォークを作成します。`https://github.com/<ユーザー名>/oobee-desktop` が作成されます。
3. フォークをクローンし、元のリポジトリを `upstream` として追加します。

   ```shell
   git clone https://github.com/<ユーザー名>/oobee-desktop.git
   cd oobee-desktop
   git remote add upstream https://github.com/GovTechSG/oobee-desktop.git
   git remote -v   # origin = 自分のフォーク、upstream = GovTechSG/oobee-desktop
   ```

   [GitHub CLI](https://cli.github.com/) を使う場合は、`gh repo fork GovTechSG/oobee-desktop --clone` で上記をまとめて実行できます。

## 2. ブランチを作成する

必ず `upstream` の最新の `main` からブランチを作成します。

```shell
git fetch upstream
git checkout -b fix/short-description upstream/main
```

ブランチ名は `fix/ja-onboarding-wording` や `feat/new-setting` のように、短く内容がわかる名前にしてください。

## 3. 変更して確認する

```shell
npm ci
npm run build
node --test tests/unit/*.test.*
CI=true DISABLE_ESLINT_PLUGIN=true npx react-scripts test --watchAll=false src
```

- 開発用にアプリを実行するには、[README.ja.md](./README.ja.md) の「実行とデバッグ（開発）」の手順（`npm run start`）に従ってください。開発版のアプリでは、README に記載のとおり Oobee (CLI) のバックエンドが事前にインストールされている必要があります。
- `README.md` を変更した場合は、同じプルリクエストで `README.ja.md` も更新するか、翻訳が未対応であることをプルリクエストに記載してください。
- UI を変更した場合は、プルリクエストにスクリーンショットを添付してください。

## 4. コミットしてフォークにプッシュする

```shell
git add <ファイル>
git commit -m "fix: 変更内容の短い要約"
git push -u origin fix/short-description
```

コミットメッセージは、このリポジトリで使われている `type: 要約` の形式（`fix:`、`feat:`、`docs:`、`chore:` など）に従ってください。

## 5. プルリクエストを作成する

1. GitHub で自分のフォークを開きます。プッシュしたブランチについて **Compare & pull request** のバナーが表示されるので、クリックします。（または **Pull requests → New pull request** を開き、**compare across forks** を選択します。）
2. 送信先を確認します: **base repository** は `GovTechSG/oobee-desktop`、**base** は `main`、**head repository** は `<ユーザー名>/oobee-desktop`、**compare** は作成したブランチです。
3. わかりやすいタイトルと説明を書きます。何を変更したか、なぜか、どのようにテストしたかを記載し、関連する Issue があればリンクしてください（例: `Fixes #123`）。
4. メンテナーが細かな修正を行えるよう、**Allow edits by maintainers** はオンのままにしてください。
5. **Create pull request** をクリックします。レビューコメントには、同じブランチに追加のコミットをプッシュして対応してください。プルリクエストは自動的に更新されます。

GitHub CLI の場合: `gh pr create --repo GovTechSG/oobee-desktop --base main`

### ブランチを最新の状態に保つ

```shell
git fetch upstream
git rebase upstream/main
git push --force-with-lease
```

## 翻訳（i18n）へのコントリビューション

Oobee Desktop は英語（`en`）と日本語（`ja`）に対応しています。誤った用語、不自然な表現、表記の揺れ、誤字、英語のまま残っている箇所など、翻訳の修正を歓迎します。ネイティブスピーカーやアクセシビリティの専門家の方のご協力は特に助かります。

### 翻訳ファイルの場所

| ファイル | 内容 |
| --- | --- |
| `src/i18n/locales/ja.json` | アプリの日本語テキスト（すべての画面、ダイアログ、ラベル、メッセージ）。日本語を修正する場合はこのファイルを編集します。 |
| `src/i18n/locales/en.json` | アプリの英語テキスト（原文） |
| `README.ja.md` | 日本語の README（`README.md` と同じ構成を保つ） |

このリポジトリにないもの:

- **スキャンレポート**（HTML レポート、サマリー PDF、CSV）のテキストは Oobee (CLI) エンジンが生成します。これらは [GovTechSG/oobee](https://github.com/GovTechSG/oobee/blob/master/CONTRIBUTING.ja.md)（`src/i18n/locales/ja/`）で修正してください。
- リリースノートやお知らせはリモートのカタログから読み込まれるため、翻訳されません。

### 翻訳のルール

- 変更するのは**値**だけです。キーは変更しないでください。
- `{placeholder}`（例: `{name}`、`{count}`）は英語と同じ表記のまま残してください。日本語の語順に合わせて文中の位置を移動するのは問題ありません。
- `<tag>…</tag>` の記号（例: `<policy>…</policy>`、`<b>…</b>`）は残してください。囲まれたテキストがリンクや太字になります。中のテキストを翻訳したり位置を移動したりするのは問題ありませんが、タグ名は変更しないでください。
- 複数形は `key_one` / `key_other` と `{count}` で表します。日本語では通常、両方に同じテキストを使います。
- 1 つの文を複数のキーに分けないでください。英語と日本語では語順が異なります。
- 用語は統一し（新しい訳語を決める前に `ja.json` で既存の訳語を検索してください）、ボタンのラベルは短くしてください。
- コードに新しいキーを追加する場合は、`en.json` と `ja.json` の**両方**に追加してください。

### 翻訳の確認方法

```shell
node --test tests/unit/*.test.*
CI=true DISABLE_ESLINT_PLUGIN=true npx react-scripts test --watchAll=false src/i18n
OOBEE_DESKTOP_LANGUAGE=ja npm run start    # 開発版のアプリを日本語で起動
```

アプリは通常 OS の言語設定に従いますが、`OOBEE_DESKTOP_LANGUAGE=ja` を指定すると OS の設定を変えずに日本語で表示できます。Windows の PowerShell では `$env:OOBEE_DESKTOP_LANGUAGE="ja"; npm run start` を使います。

`tests/unit/locales.test.mjs` では、`en.json` と `ja.json` のキー、`{placeholder}`、`<tag>` が一致していること、`src` で使われているキーがすべて存在すること、日本語の値が未翻訳のまま残っていないことを確認します。

### 翻訳のプルリクエストの書き方

レビュアーが JSON の差分を読まなくても確認できるよう、変更点を表にまとめてください。例:

| キー | 現在のテキスト | 修正案 | 理由 |
| --- | --- | --- | --- |
| `onboarding.step5Title` | あなたについて教えてください | … | より自然な表現にするため |
| `advanced.…` | … | … | スキャンレポートの用語に合わせるため |
| `urlCheck.…` | … | … | 誤字の修正 |

あると助かる情報:

- 対象の画面の変更前と変更後のスクリーンショット。
- 用語を変更した場合は、参考にした資料（例: [JIS X 8341-3](https://waic.jp/) / WAIC による WCAG の日本語訳や、Oobee レポートで使われている用語）。
- ネイティブスピーカーかどうか、また判断に迷った点。

# Research portal / 研究室ポータル

Run with Node.js 24 and persistent storage. No npm dependencies.
Node.js 24 と永続ストレージを使用します。

```sh
cd website/portal
node server.mjs
```

Open http://127.0.0.1:8787. Accounts and attendance work without a GitHub token.
GitHub トークンがなくても登録・出席機能は利用できます。

## Deployment / 公開設定

- Run one server behind HTTPS. Set PUBLIC_ORIGIN to the exact public origin without a trailing slash, HOST to 0.0.0.0 for containers, PORT to the listening port, and DATA_DIR to a private persistent directory (default ~/.yifei-portal). Static GitHub Pages cannot run this server.
- HTTPS 経由で公開し、PUBLIC_ORIGIN に末尾のスラッシュなしの公開元 URL を、DATA_DIR に非公開の永続ディレクトリを指定してください。サーバーは1台で運用します。
- Set GITHUB_TOKEN in the host's secret settings. Use a fine-grained token for louiseklocky/Research-YifeiYang only, Contents read/write. The token must be able to commit to main. Never put it in HTML or Git.
- GITHUB_TOKEN は対象リポジトリのみの Contents 読み書き権限を付け、サーバーのシークレットとして設定します。main への書き込みが必要です。
- Files up to 5 MiB are public under downloads/uploads/YYYY-MM-DD/ with random names. File contents and metadata remain intact. Extensions are checked only. Treat files as untrusted. Registration does not verify enrollment. For a class, restrict access at the proxy to campus users and limit request volume before enabling uploads.
- 提出ファイルは最大 5 MiB で一般公開されます。ファイル名はランダム化されますが、内容・メタデータは残ります。拡張子のみ確認します。在籍確認は行わないため、授業用には学内認証とアクセス制限を設定してください。
- Back up portal.sqlite privately. Sessions expire after 12 hours or restart. Attendance uses Japan time.
- portal.sqlite は非公開で保管してください。ログインは12時間または再起動で失効し、出席は日本時間で記録されます。

## Public files / 公開資料

Visit /downloads. The recursive GitHub listing is cached for 90 seconds.
The bundled 18 slide previews match only the original PPTX blob SHA.
Other PPTX, DOCX and XLSX previews use Microsoft Office Viewer when opened.
PDF, common images and plain text are displayed locally in the browser.
Unsupported formats such as ZIP are download-only.

/downloads にはサブフォルダーも表示されます。一覧は90秒間キャッシュされます。
既存の発表資料は全18ページを画像で表示します。その他の Office ファイルは
プレビュー時に Microsoft のビューアーを使用します。ZIP などはダウンロードのみです。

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

## Attendance / 出席確認

On the server Mac, double-click attendance.command and press Enter for today
or enter YYYY-MM-DD (Japan time). Alternatively run ./attendance.command YYYY-MM-DD.
Requires sqlite3 and the same DATA_DIR as the server. The list uses current
accounts, including those registered after the selected day. -- means no record.
サーバーの Mac で attendance.command を開き、日付を入力します（空欄は日本時間の本日）。
現在の全登録者を表示します。-- は指定日の記録なしを表します。

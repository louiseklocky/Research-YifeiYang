#!/bin/bash
set -eu
db="${DATA_DIR:-$HOME/.yifei-portal}/portal.sqlite"
day="${1:-}"
if [[ -z "$day" && -t 0 ]]; then
  read -rp '日付 / Date (YYYY-MM-DD, Enter = today JST): ' day
fi
day="${day:-$(TZ=Asia/Tokyo date +%F)}"
if [[ ! "$day" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
  echo 'Use YYYY-MM-DD' >&2
  exit 1
fi
echo "$day  (JST)"
sqlite3 -readonly -header -column "$db" "
SELECT count(*) AS Registered, count(a.id) AS Present, count(*)-count(a.id) AS Unmarked
FROM users u LEFT JOIN attendance a ON u.id=a.id AND a.day='$day';
SELECT u.id AS StudentID, u.name AS Name,
       coalesce(strftime('%H:%M:%S',a.stamp/1000,'unixepoch','+9 hours'),'--') AS CheckIn_JST
FROM users u LEFT JOIN attendance a ON u.id=a.id AND a.day='$day'
ORDER BY a.stamp IS NULL,a.stamp,u.id;"
if [[ -t 0 ]]; then read -rp 'Enter to close / Enter で終了 ' _; fi

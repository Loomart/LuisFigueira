#!/usr/bin/env bash
# Checks web pages. Usage: check-site.sh https://example.com [more addresses]
# Prints one line per page: OK or FAIL, HTTP status, seconds, address.
[ $# -gt 0 ] || { echo "Usage: $0 URL [URL...]" >&2; exit 2; }

for url in "$@"; do
  read -r status seconds < <(curl -sL -o /dev/null --max-time 20 -w '%{http_code} %{time_total}\n' -- "$url")
  case "$status" in
    2??) result=OK ;;
    *) result=FAIL ;;
  esac
  echo "$result ${status:-000} ${seconds:-0}s $url"
done

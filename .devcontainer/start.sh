#!/usr/bin/env bash
set -eu
umask 077
log=/tmp/ibdp-admin.log
ready() {
  curl --noproxy '*' -fsS --max-time 3 http://127.0.0.1:8740/ 2>/dev/null | grep -q 'IBDP Lab'
}
address() {
  printf '관리자 열기   https://%s-8740.%s/\n' "$CODESPACE_NAME" "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
}
# Serialize manual starts and VS Code reconnects. Do not pass the lock to the server.
exec 9>/tmp/ibdp-admin-start.lock
if command -v flock >/dev/null; then flock -w 120 9; fi
if ready; then address; exit 0; fi
printf 'IBDP Lab · %s\n' "$(date -u)" >"$log"
note() { printf '%s\n' "$*" | tee -a "$log"; }
if [ "${CODESPACES:-}" != true ] || [ -z "${CODESPACE_NAME:-}" ]; then
  note 'GitHub Codespaces 터미널에서 실행해 주세요.'
  exit 1
fi
if ! command -v node >/dev/null; then note 'Node.js가 준비되지 않았습니다.'; exit 1; fi
export GIT_TERMINAL_PROMPT=0
note '비공개 관리자 저장소에 연결하고 있습니다.'
for attempt in 1 2 3; do
  runtime=$(mktemp -d /tmp/ibdp-launch.XXXXXXXX)
  if git clone --quiet --depth=1 --single-branch --branch main https://github.com/IBDP-Lab/homepage-admin.git "$runtime" >>"$log" 2>&1; then
    break
  fi
  if [ "$attempt" = 3 ]; then
    note '관리자 저장소에 연결하지 못했습니다. GitHub의 저장소 접근 승인을 확인해 주세요.'
    exit 1
  fi
  sleep 4
done
cd "$runtime"
note '권한 확인 후 8740 포트에서 관리자를 시작합니다.'
nohup env PORT=8740 node scripts/manage.mjs 9>&- </dev/null >>"$log" 2>&1 &
pid=$!
for ((i=0; i<90; i++)); do
  if ready; then address; exit 0; fi
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 1
done
note '관리자가 아직 응답하지 않습니다. /tmp/ibdp-admin.log 파일을 확인해 주세요.'
tail -n 14 "$log"
exit 1

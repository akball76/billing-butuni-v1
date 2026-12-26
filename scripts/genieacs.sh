#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../deploy/genieacs"
umask 077
fail() { echo "$*" >&2; exit 1; }
for cmd in docker curl openssl node; do
  command -v "$cmd" >/dev/null || fail "Perlu $cmd. Ikuti docs/genieacs.md."
done
docker_cmd=(docker)
if ! docker info >/dev/null 2>&1; then docker_cmd=(sudo docker); fi
"${docker_cmd[@]}" compose version >/dev/null || fail 'Pasang Docker Compose v2.'
compose() { "${docker_cmd[@]}" compose -f compose.yaml "$@"; }
case "${1:-start}" in
  start)
    if [[ $(uname -m) == x86_64 ]] && ! grep -qw avx /proc/cpuinfo; then
      fail 'MongoDB 8 memerlukan AVX pada VM x86_64. Periksa pengaturan CPU VirtualBox.'
    fi
    if [[ ! -e .env ]]; then
      secret=$(openssl rand -hex 32)
      (set -C; printf 'UI_SECRET=%s\nCWMP_BIND=127.0.0.1\n' "$secret" > .env)
    fi
    chmod 600 .env
    compose config -q
    if ! "${docker_cmd[@]}" image inspect butuni-genieacs:1.2.16 >/dev/null 2>&1; then
      "${docker_cmd[@]}" build -t butuni-genieacs:1.2.16 .
    fi
    compose up -d
    ;;
  status) ;;
  stop) compose stop; exit ;;
  *) fail 'Gunakan start, status atau stop.' ;;
esac
compose ps
for attempt in {1..30}; do
  if curl --noproxy '*' -fs --max-time 3 http://127.0.0.1:3300/ -o /dev/null &&
    curl --noproxy '*' -fs --max-time 3 'http://127.0.0.1:17557/devices?limit=1&projection=_id' |
    node -e 'try { if (!Array.isArray(JSON.parse(require("fs").readFileSync(0,"utf8")))) process.exit(1) } catch { process.exit(1) }'; then
    echo 'Panel dan API siap. Simpan http://127.0.0.1:17557 di pengaturan billing uji.'
    exit 0
  fi
  sleep 2
done
fail 'Panel atau API belum siap. Periksa log sesuai docs/genieacs.md.'

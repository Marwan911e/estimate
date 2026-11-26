#!/usr/bin/env bash
# Starts the estimate app from the offline package (macOS / Linux). Needs only Docker.
set -euo pipefail
cd "$(dirname "$0")"

fail() { echo; echo "$1" >&2; exit 1; }

docker info >/dev/null 2>&1 || fail "Docker is not running. Start Docker, wait until it is ready, then run ./start.sh again."

# First run: create .env from the template with a random database password.
if [ ! -f .env ]; then
  password=$(LC_ALL=C tr -dc 'a-f0-9' </dev/urandom | head -c 32)
  sed "s/^DB_PASSWORD=.*/DB_PASSWORD=$password/" env.template > .env
fi

# Writes one value to .env, replacing the line or adding it.
set_env() {
  grep -v "^$1=" .env > .env.tmp || true
  printf '%s=%s\n' "$1" "$2" >> .env.tmp
  mv .env.tmp .env
}

# The AI service: ask once for its address and key, store both in .env (this folder only).
default_url="http://172.22.90.112:8001/v1"
if ! grep -Eq '^LLM_BASE_URL=.+' .env || ! grep -Eq '^LLM_API_KEY=.+' .env; then
  echo "The interviews use an AI service (by default the FH Dortmund Qwen2.5 server: FH network or VPN needed)."
fi
if ! grep -Eq '^LLM_BASE_URL=.+' .env; then
  read -r -p "AI service URL (press Enter for $default_url): " url
  url=$(printf '%s' "$url" | tr -d '[:space:]')
  url=${url:-$default_url}
  case "$url" in http://*|https://*) ;; *) fail "The URL must start with http:// or https://. Run ./start.sh again." ;; esac
  set_env LLM_BASE_URL "$url"
fi
if ! grep -Eq '^LLM_API_KEY=.+' .env; then
  read -r -s -p "Paste your AI service API key (hidden): " key; echo
  key=$(printf '%s' "$key" | tr -d '[:space:]')
  [ -n "$key" ] || fail "No key entered. Run ./start.sh again, or put it in .env as LLM_API_KEY=..."
  set_env LLM_API_KEY "$key"
fi

# Load the images once (later runs skip this).
if ! docker image inspect estimate-backend:latest >/dev/null 2>&1; then
  echo "Loading the Docker images (first run only, about a minute)..."
  docker load -i images.tar || fail "Could not load images.tar. Is the file complete?"
fi

echo "Starting the app..."
docker compose up -d --no-build || fail "docker compose failed. A common cause: port 8080 is taken (change PORT in .env)."

port=$(grep -E '^PORT=' .env | head -n 1 | cut -d= -f2)
url="http://localhost:${port:-8080}"

echo "Waiting for the backend (up to 3 minutes)..."
for _ in $(seq 60); do
  if curl -fs -o /dev/null "$url/api/hello"; then
    echo; echo "The app is running: $url"; echo "Stop it with ./stop.sh."
    exit 0
  fi
  sleep 3
done
fail "The app did not answer within 3 minutes. Check the logs with: docker compose logs backend"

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

# The FH AI service needs a key. Ask for it once and store it in .env (this folder only).
if ! grep -Eq '^LLM_API_KEY=.+' .env; then
  echo "The interviews use the FH Dortmund AI service (Qwen2.5). It needs an API key and the FH network or VPN."
  read -r -s -p "Paste your FH LLM API key (hidden): " key; echo
  key=$(printf '%s' "$key" | tr -d '[:space:]')
  [ -n "$key" ] || fail "No key entered. Run ./start.sh again, or put it in .env as LLM_API_KEY=..."
  grep -v '^LLM_API_KEY=' .env > .env.tmp || true
  printf 'LLM_API_KEY=%s\n' "$key" >> .env.tmp
  mv .env.tmp .env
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

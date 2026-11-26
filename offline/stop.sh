#!/usr/bin/env bash
# Stops the estimate app. The data stays; run ./start.sh to continue.
cd "$(dirname "$0")" && docker compose down

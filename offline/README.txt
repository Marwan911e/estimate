estimate - offline package (Team Beta, FH Dortmund IDSE)
=========================================================

You need
- Docker Desktop (Windows / macOS) or Docker with Compose (Linux), running.
- The FH Dortmund network or VPN, and an API key for the FH AI service (Qwen2.5).
  The interviews and evaluations call that service; everything else runs on this computer.

No internet download is needed: the Docker images are in images.tar.

Start (one command)
- Windows:       double-click "Start estimate.bat"
- macOS / Linux: ./start.sh

The first run loads the images (about a minute) and asks once for the AI service URL
(press Enter for the FH server) and its API key.
Both are stored only in the .env file in this folder. The app then opens at http://localhost:8080.

Stop:   "Stop estimate.bat"   or   ./stop.sh          (your data is kept)
Reset:  docker compose down -v             (deletes the database)
Logs:   docker compose logs backend

Problems
- "port is already allocated": change PORT (or DB_PORT) in .env and start again.
- Interviews fail with "could not be reached": connect to the FH network or VPN.
- Wrong URL or key: fix LLM_BASE_URL / LLM_API_KEY in .env, then run
  docker compose up -d --force-recreate backend
- Apple Silicon Mac: the images are built for x86-64; Docker Desktop runs them through emulation (slower start).

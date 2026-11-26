# Starts the estimate app from the offline package. Called by 'Start estimate.bat'; needs only Docker Desktop.
# Native commands are checked through $LASTEXITCODE; 'Stop' would turn their redirected stderr into errors (PS 5.1).
$ErrorActionPreference = 'Continue'
Set-Location -Path $PSScriptRoot

function Stop-WithMessage([string]$message) {
    Write-Host ""
    Write-Host $message -ForegroundColor Red
    exit 1
}

docker info *> $null
if ($LASTEXITCODE -ne 0) { Stop-WithMessage "Docker is not running. Start Docker Desktop, wait until it is ready, then run 'Start estimate.bat' again." }

# First run: create .env from the template with a random database password.
if (-not (Test-Path .env)) {
    $password = [guid]::NewGuid().ToString('N')
    (Get-Content env.template) -replace '^DB_PASSWORD=.*$', "DB_PASSWORD=$password" | Set-Content -Encoding ascii .env
}

# Reads one value from .env (empty if the line is missing or blank).
function Get-EnvValue([string]$name) {
    $line = Get-Content .env | Where-Object { $_ -match "^$name=" } | Select-Object -First 1
    if ($line) { return ($line -replace "^$name=", '').Trim() }
    return ''
}

# Writes one value to .env, replacing the line or adding it.
function Set-EnvValue([string]$name, [string]$value) {
    $lines = @(Get-Content .env)
    if ($lines | Where-Object { $_ -match "^$name=" }) {
        $lines = $lines | ForEach-Object { if ($_ -match "^$name=") { "$name=$value" } else { $_ } }
    } else {
        $lines += "$name=$value"
    }
    $lines | Set-Content -Encoding ascii .env
}

# The AI service: ask once for its address and key, store both in .env (this folder only).
$defaultUrl = 'http://172.22.90.112:8001/v1'
if (-not (Get-EnvValue 'LLM_BASE_URL') -or -not (Get-EnvValue 'LLM_API_KEY')) {
    Write-Host "The interviews use an AI service (by default the FH Dortmund Qwen2.5 server: FH network or VPN needed)."
}
if (-not (Get-EnvValue 'LLM_BASE_URL')) {
    $url = (Read-Host "AI service URL (press Enter for $defaultUrl)").Trim()
    if (-not $url) { $url = $defaultUrl }
    if ($url -notmatch '^https?://') { Stop-WithMessage "The URL must start with http:// or https://. Run 'Start estimate.bat' again." }
    Set-EnvValue 'LLM_BASE_URL' $url
}
if (-not (Get-EnvValue 'LLM_API_KEY')) {
    # -AsSecureString hides the key while it is typed or pasted.
    $secure = Read-Host "Paste your AI service API key (hidden)" -AsSecureString
    $key = ([Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))).Trim()
    if (-not $key) { Stop-WithMessage "No key entered. Run 'Start estimate.bat' again, or put it in .env as LLM_API_KEY=..." }
    Set-EnvValue 'LLM_API_KEY' $key
}

# Load the images once (later runs skip this).
docker image inspect estimate-backend:latest *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Loading the Docker images (first run only, about a minute)..."
    docker load -i images.tar
    if ($LASTEXITCODE -ne 0) { Stop-WithMessage "Could not load images.tar. Is the file complete?" }
}

Write-Host "Starting the app..."
docker compose up -d --no-build
if ($LASTEXITCODE -ne 0) { Stop-WithMessage "docker compose failed. See the messages above. A common cause: port 8080 is taken (change PORT in .env)." }

$port = (Get-Content .env | Where-Object { $_ -match '^PORT=' } | Select-Object -First 1) -replace '^PORT=', ''
if (-not $port) { $port = '8080' }
$url = "http://localhost:$port"

Write-Host "Waiting for the backend (up to 3 minutes)..."
$deadline = (Get-Date).AddMinutes(3)
while ((Get-Date) -lt $deadline) {
    try {
        $response = Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 "$url/api/hello"
        if ($response.StatusCode -eq 200) {
            Write-Host ""
            Write-Host "The app is running: $url" -ForegroundColor Green
            Write-Host "Stop it with 'Stop estimate.bat'."
            Start-Process $url
            exit 0
        }
    } catch { }
    Start-Sleep -Seconds 3
}
Stop-WithMessage "The app did not answer within 3 minutes. Check the logs with: docker compose logs backend"

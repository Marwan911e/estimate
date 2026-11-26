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

# The FH AI service needs a key. Ask for it once and store it in .env (this folder only).
$envLines = Get-Content .env
$keyLine = $envLines | Where-Object { $_ -match '^LLM_API_KEY=' } | Select-Object -First 1
if (-not $keyLine -or $keyLine -match '^LLM_API_KEY=\s*$') {
    Write-Host "The interviews use the FH Dortmund AI service (Qwen2.5). It needs an API key and the FH network or VPN."
    # -AsSecureString hides the key while it is typed or pasted.
    $secure = Read-Host "Paste your FH LLM API key (hidden)" -AsSecureString
    $key = ([Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))).Trim()
    if (-not $key) { Stop-WithMessage "No key entered. Run 'Start estimate.bat' again, or put it in .env as LLM_API_KEY=..." }
    if ($keyLine) {
        $envLines = $envLines | ForEach-Object { if ($_ -match '^LLM_API_KEY=') { "LLM_API_KEY=$key" } else { $_ } }
    } else {
        $envLines += "LLM_API_KEY=$key"
    }
    $envLines | Set-Content -Encoding ascii .env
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

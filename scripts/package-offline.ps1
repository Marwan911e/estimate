# Builds the offline package for reviewers: estimate-offline.zip with the Docker images and a one-command start.
# Run from the repo root on a machine with internet and Docker:  powershell -ExecutionPolicy Bypass -File scripts\package-offline.ps1
# Needs the repo's .env (compose reads DB_PASSWORD while building). The zip never contains .env or an API key.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Stop-WithMessage([string]$message) { Write-Host $message -ForegroundColor Red; exit 1 }

$images = @('postgres:17-alpine', 'estimate-backend:latest', 'estimate-frontend:latest')
$outDir = Join-Path $root 'offline-dist'
$stage = Join-Path $outDir 'estimate-offline'
$zip = Join-Path $outDir 'estimate-offline.zip'

Write-Host "1/4 Building the backend and frontend images..."
docker compose build
if ($LASTEXITCODE -ne 0) { Stop-WithMessage "docker compose build failed." }
docker image inspect postgres:17-alpine *> $null
if ($LASTEXITCODE -ne 0) { docker pull postgres:17-alpine; if ($LASTEXITCODE -ne 0) { Stop-WithMessage "Could not pull postgres:17-alpine." } }

Write-Host "2/4 Preparing $stage ..."
if (Test-Path $outDir) { Remove-Item -Recurse -Force $outDir }
New-Item -ItemType Directory -Force $stage | Out-Null
foreach ($file in 'env.template', 'start.ps1', 'Start estimate.bat', 'Stop estimate.bat', 'README.txt') {
    Copy-Item (Join-Path 'offline' $file) $stage
}
# Shell scripts need LF line endings, batch files CRLF, whatever the checkout uses.
foreach ($file in 'start.sh', 'stop.sh') {
    $text = [IO.File]::ReadAllText((Join-Path $root "offline\$file")) -replace "`r`n", "`n"
    [IO.File]::WriteAllText((Join-Path $stage $file), $text)
}
foreach ($file in 'Start estimate.bat', 'Stop estimate.bat') {
    $path = Join-Path $stage $file
    $text = [IO.File]::ReadAllText($path) -replace "`r?`n", "`r`n"
    [IO.File]::WriteAllText($path, $text)
}
# Same compose file, without the build sections (there is no source code in the package).
$compose = [IO.File]::ReadAllText((Join-Path $root 'docker-compose.yml'))
$compose = $compose -replace '(?m)^    build: .*\r?\n', ''
[IO.File]::WriteAllText((Join-Path $stage 'docker-compose.yml'), $compose)

Write-Host "3/4 Saving the images to images.tar (takes a minute)..."
docker save -o (Join-Path $stage 'images.tar') @images
if ($LASTEXITCODE -ne 0) { Stop-WithMessage "docker save failed." }

Write-Host "4/4 Zipping..."
# tar.exe (built into Windows 10+) writes zip files and has no 2 GB limit, unlike Compress-Archive in PS 5.1.
& (Join-Path $env:SystemRoot 'System32\tar.exe') -a -c -f $zip -C $outDir estimate-offline
if ($LASTEXITCODE -ne 0) { Stop-WithMessage "Zipping failed." }

$sizeMb = [math]::Round((Get-Item $zip).Length / 1MB)
Write-Host "Done: $zip ($sizeMb MB)" -ForegroundColor Green

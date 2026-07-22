# Setup FleetFlow Database
# Script to create the database and execute schema and seed scripts

param (
    [string]$DbName = "fleetflow_db",
    [string]$User = "postgres",
    [string]$Host = "localhost",
    [int]$Port = 5432,
    [string]$PsqlPath = ""
)

$ErrorActionPreference = "Stop"

# Auto-detect psql binary if not provided
if ([string]::IsNullOrWhiteSpace($PsqlPath)) {
    $cmd = Get-Command psql -ErrorAction SilentlyContinue
    if ($cmd) {
        $PsqlPath = $cmd.Source
    } else {
        $commonPaths = @(
            "C:\Program Files\PostgreSQL\18\bin\psql.exe",
            "C:\Program Files\PostgreSQL\17\bin\psql.exe",
            "C:\Program Files\PostgreSQL\16\bin\psql.exe",
            "C:\Program Files\PostgreSQL\15\bin\psql.exe",
            "/usr/bin/psql",
            "/usr/local/bin/psql"
        )
        foreach ($p in $commonPaths) {
            if (Test-Path $p) {
                $PsqlPath = $p
                break
            }
        }
    }
}

if (-not $PsqlPath -or -not (Test-Path $PsqlPath)) {
    Write-Error "PostgreSQL CLI (psql) was not found. Please install PostgreSQL or add psql to your system PATH."
    exit 1
}

Write-Host "Setting up FleetFlow database..." -ForegroundColor Cyan

# Locate SQL files using relative script directory
$ScriptDir = $PSScriptRoot
if (-not $ScriptDir) {
    $ScriptDir = "."
}

$SchemaFile = Join-Path $ScriptDir "schema.sql"
$SeedFile = Join-Path $ScriptDir "seed.sql"

# 1. Create database if it doesn't exist yet
$checkDbCmd = "& '$PsqlPath' -h $Host -p $Port -U $User -tAc `"SELECT 1 FROM pg_database WHERE datname='$DbName';`""
$dbExists = Invoke-Expression $checkDbCmd 2>$null

if ($dbExists.Trim() -ne "1") {
    Write-Host "Creating database '$DbName'..." -ForegroundColor Green
    & "$PsqlPath" -h $Host -p $Port -U $User -c "CREATE DATABASE $DbName;"
} else {
    Write-Host "Database '$DbName' already exists." -ForegroundColor Green
}

# 2. Run schema.sql
Write-Host "Running schema.sql..." -ForegroundColor Yellow
& "$PsqlPath" -h $Host -p $Port -U $User -d $DbName -f "$SchemaFile"

# 3. Run seed.sql
Write-Host "Running seed.sql..." -ForegroundColor Yellow
& "$PsqlPath" -h $Host -p $Port -U $User -d $DbName -f "$SeedFile"

Write-Host "Database setup complete!" -ForegroundColor Green

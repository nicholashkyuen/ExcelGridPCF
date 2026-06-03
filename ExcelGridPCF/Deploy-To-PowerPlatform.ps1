#Requires -Version 5.1
<#
.SYNOPSIS
    Deploys the FinancialPlanningGrid PCF component to Power Platform

.DESCRIPTION
    This script automates the process of packaging and deploying the PCF component
    to a Power Platform environment using the pac CLI.

.PARAMETER EnvironmentUrl
    The URL of the target Power Platform environment (e.g., https://your-org.crm.dynamics.com)

.PARAMETER SolutionName
    The name of the solution to create (default: FinancialPlanningGrid)

.PARAMETER PublisherPrefix
    The publisher prefix for the solution (default: fpg)

.EXAMPLE
    .\Deploy-To-PowerPlatform.ps1 -EnvironmentUrl "https://your-org.crm.dynamics.com"

.EXAMPLE
    .\Deploy-To-PowerPlatform.ps1 -EnvironmentUrl "https://your-org.crm.dynamics.com" -PublisherPrefix "custom"
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)]
    [string]$EnvironmentUrl,

    [Parameter(Mandatory=$false)]
    [string]$SolutionName = "FinancialPlanningGrid",

    [Parameter(Mandatory=$false)]
    [string]$PublisherPrefix = "fpg"
)

# Error handling
$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "PCF Deployment Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check prerequisites
Write-Host "[Step 1/6] Checking prerequisites..." -ForegroundColor Yellow

# Check if pac CLI is installed
$pacPath = Get-Command pac -ErrorAction SilentlyContinue
if (-not $pacPath) {
    Write-Error "Power Platform CLI (pac) is not installed or not in PATH.`nPlease install from: https://aka.ms/powerplatformcli"
}
Write-Host "  ✓ pac CLI found" -ForegroundColor Green

# Check Node.js
$nodeVersion = node --version 2>$null
if (-not $nodeVersion) {
    Write-Error "Node.js is not installed. Please install from: https://nodejs.org/"
}
Write-Host "  ✓ Node.js $($nodeVersion)" -ForegroundColor Green

# Check if we're in the right directory
if (-not (Test-Path "package.json")) {
    Write-Error "package.json not found. Please run this script from the PCF project root."
}
Write-Host "  ✓ Project files found" -ForegroundColor Green

# Step 2: Build the component
Write-Host ""
Write-Host "[Step 2/6] Building PCF component..." -ForegroundColor Yellow
Write-Host "  - Installing dependencies..." -NoNewline
npm install --silent 2>&1 | Out-Null
Write-Host " Done" -ForegroundColor Green

Write-Host "  - Building component..." -NoNewline
npm run build --silent 2>&1 | Out-Null
Write-Host " Done" -ForegroundColor Green

# Step 3: Authenticate
Write-Host ""
Write-Host "[Step 3/6] Authenticating with Power Platform..." -ForegroundColor Yellow

$authProfiles = pac auth list --json 2>$null | ConvertFrom-Json -ErrorAction SilentlyContinue
$envProfile = $authProfiles | Where-Object { $_.Resource -eq $EnvironmentUrl }

if (-not $envProfile) {
    Write-Host "  Creating new authentication profile..." -ForegroundColor Gray
    pac auth create --url $EnvironmentUrl
} else {
    Write-Host "  Using existing profile: $($envProfile.Name)" -ForegroundColor Gray
    pac auth select --index $envProfile.Index
}

# Step 4: Create/Prepare solution
Write-Host ""
Write-Host "[Step 4/6] Preparing solution..." -ForegroundColor Yellow

$solutionFolder = ".\Solution"
$solutionExists = Test-Path $solutionFolder

if (-not $solutionExists) {
    Write-Host "  - Creating new solution project..." -ForegroundColor Gray
    pac solution init --publisher-name $SolutionName --publisher-prefix $PublisherPrefix
} else {
    Write-Host "  - Solution folder exists, will update" -ForegroundColor Gray
}

Write-Host "  - Adding PCF reference to solution..." -ForegroundColor Gray
Set-Location $solutionFolder
pac solution add-reference --path ..
Set-Location ..

# Step 5: Build solution
Write-Host ""
Write-Host "[Step 5/6] Building solution package..." -ForegroundColor Yellow
Write-Host "  - Restoring NuGet packages..." -NoNewline
msbuild "$solutionFolder\$SolutionName.cdsproj" /t:restore /p:Configuration=Release 2>&1 | Out-Null
Write-Host " Done" -ForegroundColor Green

Write-Host "  - Building solution..." -NoNewline
msbuild "$solutionFolder\$SolutionName.cdsproj" /p:Configuration=Release 2>&1 | Out-Null
Write-Host " Done" -ForegroundColor Green

# Step 6: Deploy
Write-Host ""
Write-Host "[Step 6/6] Deploying to Power Platform..." -ForegroundColor Yellow

$zipFile = ".\$SolutionName.zip"
$solutionBinFolder = "$solutionFolder\bin\Release"

# Find the solution zip file
$solutionZip = Get-ChildItem $solutionBinFolder -Filter "*.zip" | Select-Object -First 1

if ($solutionZip) {
    Copy-Item $solutionZip.FullName $zipFile -Force
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "Solution package created: $zipFile" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""

    $deploy = Read-Host "Deploy now? (y/n)"
    if ($deploy -eq 'y' -or $deploy -eq 'Y') {
        Write-Host "Uploading to Power Platform..." -ForegroundColor Yellow
        pac solution import --path $zipFile --async
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "Deployment Complete!" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Cyan
        Write-Host "Package ready for manual import:" -ForegroundColor Cyan
        Write-Host "  File: $zipFile" -ForegroundColor White
        Write-Host "  Go to: https://make.powerapps.com" -ForegroundColor White
        Write-Host "  Solutions > Import" -ForegroundColor White
        Write-Host "========================================" -ForegroundColor Cyan
    }
} else {
    Write-Error "Solution ZIP file not found in $solutionBinFolder"
}

Write-Host ""

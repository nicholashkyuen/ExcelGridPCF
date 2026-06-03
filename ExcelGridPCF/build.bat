@echo off
REM Build script for FinancialPlanningGrid PCF Component
REM This script builds the PCF and prepares it for deployment

echo ====================================
echo PCF Build Script
echo ====================================
echo.

REM Step 1: Clean previous builds
echo [1/4] Cleaning previous builds...
call npm run clean
if %ERRORLEVEL% neq 0 (
    echo ERROR: Clean failed
    exit /b 1
)

REM Step 2: Install dependencies
echo [2/4] Installing dependencies...
call npm install
if %ERRORLEVEL% neq 0 (
    echo ERROR: npm install failed
    exit /b 1
)

REM Step 3: Build the component
echo [3/4] Building component...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo ERROR: Build failed
    exit /b 1
)

REM Step 4: Refresh types
echo [4/4] Refreshing type definitions...
call npm run refreshTypes
if %ERRORLEVEL% neq 0 (
    echo WARNING: Type refresh may have warnings (this is usually OK)
)

echo.
echo ====================================
echo Build Complete!
echo ====================================
echo.
echo Next steps:
echo   1. Test locally: npm run start
echo   2. Create solution: pac solution add-reference --path .
echo   3. Import solution to Power Platform
echo.
pause

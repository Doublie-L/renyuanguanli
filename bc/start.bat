@echo off

echo Starting backend service...
echo ====================================

REM Check if dependencies are installed
if not exist "node_modules" (
    echo Dependencies not found, installing...
    npm install --production
    if %ERRORLEVEL% neq 0 (
        echo Failed to install dependencies
        pause
        exit /b 1
    )
)

REM Start the service
echo Starting Express server...
npm start

REM Wait for user input
echo Service stopped
pause
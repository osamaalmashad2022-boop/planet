@echo off
echo Starting Solar System Website...

:: Check if Node.js is installed
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed!
    echo This project requires Node.js to run the local server.
    echo Please download and install it from: https://nodejs.org/
    echo.
    echo After installing, run this file again.
    pause
    exit
)

echo Starting local server...
start http://localhost:8081
node server.js
pause

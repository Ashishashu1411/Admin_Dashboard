@echo off
setlocal EnableDelayedExpansion

cd /d "%~dp0"

if not exist "server-mysql\node_modules" (
  echo Installing backend dependencies...
  cd /d server-mysql
  call npm.cmd install
  cd /d "%~dp0"
)

if not exist "client\node_modules" (
  echo Installing frontend dependencies...
  cd /d client
  call npm.cmd install
  cd /d "%~dp0"
)

echo Starting GBU MySQL backend...
start "GBU Backend" cmd /k "cd /d server-mysql && npm.cmd run dev"

echo Waiting for backend health check...
set "BACKEND_READY=0"
for /L %%I in (1,1,25) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5001/api/health -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
  if !errorlevel! EQU 0 (
    set "BACKEND_READY=1"
    goto :backend_ok
  )
  timeout /t 1 /nobreak >nul
)

:backend_ok
if "!BACKEND_READY!"=="1" (
  echo Backend is running on http://127.0.0.1:5001
) else (
  echo Backend is not healthy yet. Check MySQL and backend terminal.
)

echo Starting React Vite frontend...
start "GBU Frontend" cmd /k "cd /d client && npm.cmd run dev"
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo Done.
endlocal

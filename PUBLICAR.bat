@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Pauta - PUBLICAR
where node >nul 2>nul || (echo Precisa instalar o Node.js: https://nodejs.org ^(versao LTS^) & pause & exit /b 1)
where vercel >nul 2>nul || call npm install --global vercel@latest --no-audit --no-fund
echo.
echo Isto coloca no ar a versao que esta nesta pasta.
echo Antes, roda os testes de seguranca. O banco de verdade e atualizado sozinho.
echo.
pause
if not exist "node_modules\next\package.json" call npm install --no-audit --no-fund --loglevel=error
call npm test
if errorlevel 1 (echo. & echo OS TESTES FALHARAM. Nada foi publicado. & pause & exit /b 1)
call vercel deploy --prod
pause

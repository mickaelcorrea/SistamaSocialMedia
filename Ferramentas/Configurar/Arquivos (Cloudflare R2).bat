@echo off
chcp 65001 >nul
cd /d "%~dp0..\.."
title Pauta - Arquivos (Cloudflare R2)
where node >nul 2>nul || (echo Precisa instalar o Node.js: https://nodejs.org ^(versao LTS^) & pause & exit /b 1)
node scripts\configurar-r2.mjs
echo.
pause

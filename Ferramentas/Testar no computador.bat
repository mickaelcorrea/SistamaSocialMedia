@echo off
chcp 65001 >nul
cd /d "%~dp0.."
title Pauta - teste LOCAL (nada vai para o ar)
where node >nul 2>nul || (echo Precisa instalar o Node.js: https://nodejs.org ^(versao LTS^) & pause & exit /b 1)
if not exist "node_modules\next\package.json" (
  echo Instalando as ferramentas ^(so na primeira vez^)...
  call npm install --no-audit --no-fund --loglevel=error
)
echo.
echo Abra no navegador: http://localhost:3000
echo Usa o banco de TESTE, com dados de exemplo. Para parar, feche esta janela.
echo.
call npm run dev
pause

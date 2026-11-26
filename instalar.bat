@echo off
chcp 65001 >nul
title Instalar - Visto so respondendo (WhatsApp Web)
set "PASTA=%USERPROFILE%\VistoWpp"

echo.
echo  Instalando a extensao em: %PASTA%
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12'; $d='%PASTA%'; New-Item -ItemType Directory -Force -Path $d | Out-Null; Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/carlositaloo/visto-wpp/main/atualizar.ps1' -OutFile (Join-Path $d 'atualizar.ps1')"
if errorlevel 1 goto erro

powershell -NoProfile -ExecutionPolicy Bypass -File "%PASTA%\atualizar.ps1" -Destino "%PASTA%"
if not exist "%PASTA%\manifest.json" goto erro

echo.
echo  Criando a tarefa que atualiza sozinho (a cada 1 hora e ao ligar o PC)...
schtasks /Create /F /TN "VistoWpp Atualizar" /SC HOURLY /TR "wscript.exe \"%PASTA%\atualizar.vbs\"" >nul
schtasks /Create /F /TN "VistoWpp Atualizar ao entrar" /SC ONLOGON /TR "wscript.exe \"%PASTA%\atualizar.vbs\"" >nul 2>nul

echo.
echo  ============================================================
echo   Falta so 1 vez, no Chrome:
echo   1. Vai abrir a pagina chrome://extensions
echo   2. Ligue o "Modo do desenvolvedor" (canto de cima, a direita)
echo   3. Clique em "Carregar sem compactacao"
echo   4. Escolha a pasta:  %PASTA%
echo   5. Abra o WhatsApp Web numa aba nova
echo.
echo   Depois disso as atualizacoes chegam sozinhas.
echo  ============================================================
echo.
echo %PASTA%| clip
echo  (O caminho da pasta ja foi copiado. E so colar com Ctrl+V.)
start "" chrome "chrome://extensions"
explorer "%PASTA%"
pause
exit /b 0

:erro
echo.
echo  Deu erro ao baixar. Confira a internet e tente de novo.
pause
exit /b 1

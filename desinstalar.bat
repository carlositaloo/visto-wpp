@echo off
title Desinstalar atualizador - Visto so respondendo
echo.
echo  Isto so tira as tarefas que atualizam sozinho.
echo  Para tirar a extensao, use o botao Remover em chrome://extensions.
echo  A pasta %USERPROFILE%\VistoWpp fica. Apague a mao se quiser.
echo.
schtasks /Delete /F /TN "VistoWpp Atualizar" 2>nul
schtasks /Delete /F /TN "VistoWpp Atualizar ao entrar" 2>nul
echo  Pronto.
pause

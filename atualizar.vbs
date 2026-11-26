' Roda o atualizar.ps1 sem abrir janela preta.
Set sh = CreateObject("WScript.Shell")
pasta = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.Run "powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & pasta & "\atualizar.ps1"" -Destino """ & pasta & """", 0, False

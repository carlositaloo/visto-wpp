# Baixa a versao nova da extensao do GitHub e copia por cima da pasta instalada.
# Roda sozinho pela tarefa "VistoWpp Atualizar" do Windows. Nao apaga nada fora da pasta.
param([string]$Destino = "$env:USERPROFILE\VistoWpp")

$ErrorActionPreference = 'Stop'
$Repo = 'carlositaloo/visto-wpp'
$Zip  = "https://github.com/$Repo/archive/refs/heads/main.zip"
$Tmp  = Join-Path $env:TEMP ('VistoWpp_' + [guid]::NewGuid().ToString('N'))
$Log  = Join-Path $Destino 'atualizar.log'

function Escrever($t) {
  $linha = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  ' + $t
  Write-Host $linha
  try { Add-Content -Path $Log -Value $linha -Encoding UTF8 } catch {}
}

try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  New-Item -ItemType Directory -Force -Path $Tmp | Out-Null
  New-Item -ItemType Directory -Force -Path $Destino | Out-Null

  $arq = Join-Path $Tmp 'ext.zip'
  Invoke-WebRequest -Uri $Zip -OutFile $arq -UseBasicParsing
  Expand-Archive -Path $arq -DestinationPath $Tmp -Force
  $origem = Get-ChildItem -Path $Tmp -Directory | Select-Object -First 1
  if (-not $origem -or -not (Test-Path (Join-Path $origem.FullName 'manifest.json'))) {
    throw 'O zip baixado nao tem manifest.json'
  }

  $novo = (Get-Content (Join-Path $origem.FullName 'manifest.json') -Raw | ConvertFrom-Json).version
  $atual = ''
  $mAtual = Join-Path $Destino 'manifest.json'
  if (Test-Path $mAtual) { $atual = (Get-Content $mAtual -Raw | ConvertFrom-Json).version }

  if ($novo -eq $atual) {
    Escrever "Ja esta na versao $atual."
  } else {
    # Copia os arquivos novos por cima. Mantem o log.
    Copy-Item -Path (Join-Path $origem.FullName '*') -Destination $Destino -Recurse -Force
    Escrever "Atualizado de '$atual' para '$novo'."
  }
} catch {
  Escrever ('Erro: ' + $_.Exception.Message)
} finally {
  if (Test-Path $Tmp) { Remove-Item -Path $Tmp -Recurse -Force -ErrorAction SilentlyContinue }
}

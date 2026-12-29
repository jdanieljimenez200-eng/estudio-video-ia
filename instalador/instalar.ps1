# Instalador del estudio para Windows. Lo abre Instalar.bat.
#   -Si       acepta instalar lo que falte sin preguntar
#   -SinAbrir no abre el panel al terminar
param([switch]$Si, [switch]$SinAbrir)
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }
$Raiz = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Raiz

function Update-Ruta {
  $extra = @([Environment]::GetEnvironmentVariable('Path', 'Machine'), [Environment]::GetEnvironmentVariable('Path', 'User'))
  # Sin repetidas: una ruta de más de 8191 letras deja a la terminal sin encontrar ningún programa.
  $env:Path = ((@($env:Path) + $extra) -join ';' -split ';' | Where-Object { $_ } | Select-Object -Unique) -join ';'
}
function Read-Salida([string]$Programa, [string[]]$Argumentos) {
  if (-not (Get-Command $Programa -ErrorAction SilentlyContinue)) { return '' }
  $antes = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  try { $t = (& $Programa @Argumentos 2>$null | Out-String).Trim(); if ($LASTEXITCODE -eq 0) { return $t } } catch { } finally { $ErrorActionPreference = $antes }
  return ''
}
function Test-Node { $v = Read-Salida 'node' @('-v'); return ($v -match '^v(\d+)' -and [int]$Matches[1] -ge 22) }
# El "python" que trae Windows de fábrica solo abre la tienda: hay que comprobar que de verdad responda.
function Get-Python {
  foreach ($c in @('python', 'py')) {
    $r = Read-Salida $c @('-c', 'import sys; print(sys.executable if sys.version_info >= (3, 10) else str())')
    if ($r -and (Test-Path -LiteralPath $r)) { return $r }
  }
  return ''
}
function Test-FFmpeg { return [bool]((Read-Salida 'ffmpeg' @('-version')) -and (Read-Salida 'ffprobe' @('-version'))) }
function Test-Git { return [bool](Read-Salida 'git' @('--version')) }

function Install-Falta([string]$Nombre, [string]$Para, [string]$Id, [string]$Web, [scriptblock]$Listo) {
  if (& $Listo) { Write-Host "  [ok]    $Nombre" -ForegroundColor Green; return }
  Write-Host "  [falta] $Nombre. $Para" -ForegroundColor Yellow
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { Write-Host "          Instálalo desde $Web y vuelve a abrir Instalar.bat."; exit 1 }
  $r = 's'
  if (-not $Si) { $r = Read-Host "          ¿Lo instalo ahora desde $Web? (s/n)" }
  if ($r -notmatch '^\s*[sSyY]') { Write-Host "          Sin $Nombre el estudio no funciona. Instálalo desde $Web y vuelve a abrir Instalar.bat."; exit 1 }
  & winget install --id $Id -e --source winget
  Update-Ruta
  if (-not (& $Listo)) { Write-Host "          Windows todavía no lo encuentra. Cierra esta ventana y vuelve a abrir Instalar.bat. Si sigue igual, instálalo desde $Web."; exit 1 }
  Write-Host "  [ok]    $Nombre" -ForegroundColor Green
}

Write-Host "`nEstudio de video con IA: instalación`n" -ForegroundColor Cyan
# HyperFrames no puede crear proyectos en Windows si la ruta lleva tildes o eñes: Node se cierra al copiar carpetas.
if ($Raiz -match '[^\x20-\x7E]') {
  Write-Host "Esta carpeta tiene tildes, eñes u otros signos en su ruta, y así no se pueden crear videos:" -ForegroundColor Yellow
  Write-Host "  $Raiz"
  Write-Host "Muévela a un lugar sin ellos, por ejemplo C:\estudio-video-ia, y vuelve a abrir Instalar.bat."
  exit 1
}

Write-Host "Reviso los programas que hacen falta:"
Update-Ruta
Install-Falta 'Node.js 22 o superior' 'Hace funcionar el panel.' 'OpenJS.NodeJS.LTS' 'https://nodejs.org' { Test-Node }
Install-Falta 'Python 3.10 o superior' 'Revisa y guarda los videos.' 'Python.Python.3.13' 'https://www.python.org/downloads' { [bool](Get-Python) }
Install-Falta 'FFmpeg' 'Corta y convierte videos.' 'Gyan.FFmpeg' 'https://ffmpeg.org/download.html' { Test-FFmpeg }
Install-Falta 'Git' 'Descarga las guías para la IA.' 'Git.Git' 'https://git-scm.com' { Test-Git }

$ErrorActionPreference = 'Continue'
& node instalador\preparar.mjs (Get-Python) @(if ($Si) { '--si' })
if ($LASTEXITCODE -ne 0) { exit 1 }
Write-Host "`nPara volver otro día, abre 'Abrir panel.bat'." -ForegroundColor Cyan
if (-not $SinAbrir) { Start-Process -FilePath (Join-Path $Raiz 'Abrir panel.bat') }

#!/usr/bin/env bash
# Instalador del estudio para Mac y Linux: bash instalar.sh
#   --si         acepta instalar lo que falte sin preguntar
#   --sin-abrir  no abre el panel al terminar
set -u
cd "$(dirname "$0")" || exit 1
SI=0; ABRIR=1
for a in "$@"; do case "$a" in --si) SI=1 ;; --sin-abrir) ABRIR=0 ;; *) echo "No conozco la opción $a"; exit 1 ;; esac; done
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

SISTEMA="$(uname -s)"; GESTOR=""
if [ "$SISTEMA" = Darwin ]; then command -v brew >/dev/null 2>&1 && GESTOR=brew
else for g in apt-get dnf pacman; do command -v "$g" >/dev/null 2>&1 && { GESTOR="$g"; break; }; done; fi

hay_node() { command -v node >/dev/null 2>&1 && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ]; }
python_bueno() { for p in python3.13 python3.12 python3.11 python3.10 python3; do command -v "$p" >/dev/null 2>&1 && "$p" -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>/dev/null && { command -v "$p"; return 0; }; done; return 1; }
hay_python() { python_bueno >/dev/null && { [ "$SISTEMA" = Darwin ] || "$(python_bueno)" -c 'import ensurepip' 2>/dev/null; }; }
hay_ffmpeg() { command -v ffmpeg >/dev/null 2>&1 && command -v ffprobe >/dev/null 2>&1; }
hay_git() { git --version >/dev/null 2>&1; }

# falta <nombre> <para qué> <comprobación> <web> <brew> <apt> <dnf> <pacman>; un guion significa "instálalo a mano"
falta() {
  if "$3"; then echo "  [ok]    $1"; return; fi
  echo "  [falta] $1. $2"
  local paquetes orden=""
  case "$GESTOR" in brew) paquetes="$5" ;; apt-get) paquetes="$6" ;; dnf) paquetes="$7" ;; pacman) paquetes="$8" ;; *) paquetes="-" ;; esac
  if [ "$paquetes" != "-" ]; then case "$GESTOR" in
    brew) orden="brew install $paquetes" ;;
    apt-get) orden="sudo apt-get install -y $paquetes" ;;
    dnf) orden="sudo dnf install -y $paquetes" ;;
    pacman) orden="sudo pacman -S --needed $paquetes" ;;
  esac; fi
  if [ -z "$orden" ]; then echo "          Instálalo desde $4 y vuelve a ejecutar: bash instalar.sh"; exit 1; fi
  local r=s
  if [ "$SI" = 0 ]; then printf '          ¿Lo instalo con "%s"? (s/n) ' "$orden"; read -r r || r=n; fi
  case "$r" in [sSyY]*) ;; *) echo "          Sin $1 el estudio no funciona. Instálalo y vuelve a ejecutar: bash instalar.sh"; exit 1 ;; esac
  # Son órdenes fijas de esta misma lista, sin datos del usuario.
  $orden
  hash -r
  "$3" || { echo "          No quedó disponible. Instálalo desde $4 y vuelve a ejecutar: bash instalar.sh"; exit 1; }
  echo "  [ok]    $1"
}

printf '\nEstudio de video con IA: instalación\n\nReviso los programas que hacen falta:\n'
[ "$SISTEMA" = Darwin ] && [ -z "$GESTOR" ] && echo "  (Con Homebrew, https://brew.sh, puedo instalar lo que falte por ti.)"
falta "Node.js 22 o superior" "Hace funcionar el panel." hay_node https://nodejs.org node - - nodejs\ npm
falta "Python 3.10 o superior" "Revisa y guarda los videos." hay_python https://www.python.org/downloads python python3\ python3-venv python3 python
falta "FFmpeg" "Corta y convierte videos." hay_ffmpeg https://ffmpeg.org/download.html ffmpeg ffmpeg - ffmpeg
falta "Git" "Descarga las guías para la IA." hay_git https://git-scm.com git git git git

node instalador/preparar.mjs "$(python_bueno)" $([ "$SI" = 1 ] && echo --si) || exit 1
printf '\nPara abrirlo otro día: bash abrir-panel.sh\n'
[ "$ABRIR" = 1 ] && exec bash abrir-panel.sh
exit 0

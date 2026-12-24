#!/usr/bin/env bash
# Abre el panel en Mac y Linux. Déjalo abierto mientras trabajas; se apaga con Ctrl+C.
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$PATH"
command -v node >/dev/null 2>&1 || { echo "Falta Node.js. Ejecuta primero: bash instalar.sh"; exit 1; }
exec node panel/servidor.js --abrir

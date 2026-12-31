#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
echo "Installing server tools..."
npm install --no-audit --no-fund
npm run build

echo ""
echo "=================================================="
echo " QuickBite Personal Localhost Mode is starting!"
echo " Open Chrome on this phone and visit:"
echo "   http://localhost:8787"
echo " Press Ctrl+C in Termux to stop."
echo "=================================================="
echo ""

LOCAL_MODE=true PORT=8787 node dist/index.js

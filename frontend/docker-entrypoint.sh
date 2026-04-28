#!/bin/sh
set -e

# Ensure uploads dir exists and is writable (volume mount may create it as root)
mkdir -p ./public/uploads 2>/dev/null || true

echo "Starting Next.js..."
exec node server.js

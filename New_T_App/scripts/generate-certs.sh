#!/usr/bin/env bash
# Self-signed cert for HTTPS on LAN (phone camera access).
set -e
DIR="$(cd "$(dirname "$0")/.." && pwd)/backend/certs"
mkdir -p "$DIR"
openssl req -x509 -newkey rsa:2048 \
  -keyout "$DIR/key.pem" \
  -out "$DIR/cert.pem" \
  -days 365 -nodes \
  -subj "/CN=telepresence-robot/O=Local/L=LAN"
echo "Created $DIR/cert.pem and key.pem"
echo "Start with: USE_HTTPS=true npm run start"

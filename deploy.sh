#!/usr/bin/env bash
# =======================================================
#  deploy.sh — VDS Deployment Script for app.antirisk.uz
#  Run on your VDS as: bash deploy.sh
# =======================================================
set -e

APP_DIR="/var/www/antirisk"
REPO_URL="https://github.com/YOURUSER/YOURREPO.git"  # <-- change this

echo "========================================"
echo "  antirisk.uz — Deploying to Production"
echo "========================================"

# ── Pull latest code ──────────────────────────────────
echo "[1/6] Pulling latest code..."
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR"
  git pull origin main
else
  git clone "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi

# ── Backend dependencies ───────────────────────────────
echo "[2/6] Installing backend dependencies..."
cd "$APP_DIR/backend"
npm ci --omit=dev

# ── Frontend build ─────────────────────────────────────
echo "[3/6] Building frontend..."
cd "$APP_DIR/frontend"
npm ci
npm run build

# ── Ensure upload dirs exist ───────────────────────────
echo "[4/6] Ensuring directories..."
mkdir -p "$APP_DIR/backend/uploads"
mkdir -p "$APP_DIR/backend/public/qr"
mkdir -p /var/log/pm2

# ── Restart PM2 ───────────────────────────────────────
echo "[5/6] Restarting PM2 processes..."
cd "$APP_DIR"
pm2 start ecosystem.config.js --env production || pm2 reload ecosystem.config.js
pm2 save

# ── Reload Nginx ──────────────────────────────────────
echo "[6/6] Reloading Nginx..."
sudo nginx -t && sudo systemctl reload nginx

echo ""
echo "✅  Deploy complete! Visit: https://app.antirisk.uz"

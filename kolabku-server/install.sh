#!/bin/bash
# KolabKu render server installer (Ubuntu 24.04). Run once as root; safe to run again to update.
set -e
exec > >(tee -a /var/log/kk-install.log /dev/console) 2>&1
trap 'echo INSTALL_FAILED at line $LINENO' ERR
echo INSTALL_START
export DEBIAN_FRONTEND=noninteractive
HOST="${KK_HOST:?set KK_HOST, e.g. 66-42-61-124.sslip.io}"
BRANCH="${KK_BRANCH:-server-render}"   # raw clip -> short video: run with KK_BRANCH=server-render-rawcut-31dec
apt-get update -y
apt-get install -y ffmpeg curl git ufw python3-flask python3-pip debian-keyring debian-archive-keyring apt-transport-https gpg fonts-noto-core fonts-noto-color-emoji fonts-liberation python3-numpy python3-pil python3-fonttools libraqm0
pip3 install --break-system-packages playwright
pip3 install --break-system-packages --ignore-installed faster-whisper || echo WHISPER_PIP_FAILED
if ! command -v google-chrome >/dev/null; then
  curl -fsSL -o /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  apt-get install -y /tmp/chrome.deb
fi
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y && apt-get install -y caddy
fi
mkdir -p /opt/kolabku /var/lib/kolabku-convert
rm -rf /tmp/ngam && git clone --depth 1 -b "$BRANCH" https://github.com/karthzrestujaya-a11y/ngambelini /tmp/ngam
cp /tmp/ngam/kolabku-server/check_captions.py /tmp/ngam/kolabku-server/server.py /tmp/ngam/kolabku-server/render_worker.py /tmp/ngam/kolabku-server/rawcut.py /tmp/ngam/kolabku-server/rawmusic.py /opt/kolabku/
mkdir -p /opt/kolabku/fonts && cp /tmp/ngam/kolabku-server/fonts/* /opt/kolabku/fonts/
[ -f /opt/kolabku/env ] || cat > /opt/kolabku/env <<ENV
KK_TOKEN=$(head -c 24 /dev/urandom | base64 | tr -d '/+=')
KK_SB_URL=https://okotkpoagvnrktpsftap.supabase.co
KK_SB_KEY=sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ
KK_WORKER=/opt/kolabku/render_worker.py
KK_WORKERS=1
KK_DATA=/var/lib/kolabku-convert
ENV
chmod 600 /opt/kolabku/env
cat > /etc/systemd/system/kolabku-convert.service <<UNIT
[Unit]
Description=KolabKu render server
After=network.target
[Service]
EnvironmentFile=/opt/kolabku/env
WorkingDirectory=/opt/kolabku
ExecStart=/usr/bin/python3 /opt/kolabku/server.py
Restart=always
[Install]
WantedBy=multi-user.target
UNIT
cat > /etc/caddy/Caddyfile <<CADDY
$HOST {
  request_body {
    max_size 600MB
  }
  reverse_proxy 127.0.0.1:8080
}
CADDY
ufw allow 22/tcp; ufw allow 80/tcp; ufw allow 443/tcp; ufw delete allow 8080/tcp 2>/dev/null || true
ufw --force enable
python3 -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8')" && echo WHISPER_READY || echo WHISPER_FAILED
systemctl daemon-reload
systemctl enable --now kolabku-convert
systemctl restart kolabku-convert caddy
echo INSTALL_DONE

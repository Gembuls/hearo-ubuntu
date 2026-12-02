#!/usr/bin/env bash
# ============================================================
# Hearo - skrip deploy/update di Ubuntu (Docker Compose)
#
# Pemakaian:
#   ./deploy.sh                  # build + start (migrasi otomatis)
#   ./deploy.sh data.sql         # import dump SQL dulu, lalu start
#
# Aman dijalankan berulang: .env, volume database, dan storage tidak dihapus.
# ============================================================
set -euo pipefail
cd "$(dirname "$0")"

IMPORT_SQL="${1:-}"

# ---------- 1. Pastikan .env ada ----------
if [ ! -f .env ]; then
    cp .env.example .env
    echo "=============================================================="
    echo " File .env baru dibuat dari .env.example."
    echo " Edit dulu file tersebut, terutama:"
    echo "   - APP_URL   (http://IP_SERVER)"
    echo "   - DB_PASSWORD / DB_ROOT_PASSWORD"
    echo " Lalu jalankan ./deploy.sh lagi."
    echo "=============================================================="
    exit 1
fi

# ---------- 1b. Peringatan konfigurasi yang belum diubah ----------
if grep -q "GANTI_DENGAN_IP_SERVER" .env; then
    echo "[deploy] PERINGATAN: APP_URL di .env masih placeholder."
    echo "          Ganti dengan http://IP_SERVER agar URL yang dihasilkan benar."
fi
if grep -qE '^DB_PASSWORD=ganti_password_db_kuat$|^DB_ROOT_PASSWORD=ganti_root_password_kuat$' .env; then
    echo "[deploy] PERINGATAN: DB_PASSWORD / DB_ROOT_PASSWORD masih nilai contoh."
    echo "          Sebaiknya ganti sebelum deploy pertama."
fi

# ---------- 2. Buat APP_KEY kalau masih kosong ----------
if grep -qE '^APP_KEY=[[:space:]]*$' .env; then
    if command -v openssl >/dev/null 2>&1; then
        KEY="base64:$(openssl rand -base64 32 | tr -d '\n')"
        if sed --version >/dev/null 2>&1; then
            sed -i "s|^APP_KEY=.*|APP_KEY=${KEY}|" .env
        else
            sed -i '' "s|^APP_KEY=.*|APP_KEY=${KEY}|" .env
        fi
        echo "[deploy] APP_KEY dibuat otomatis."
    else
        echo "[deploy] openssl tidak ditemukan. Isi APP_KEY manual di .env."
        exit 1
    fi
fi

# ---------- 3. Nyalakan database lebih dulu ----------
echo "[deploy] Menyiapkan database..."
docker compose up -d db

echo "[deploy] Menunggu MySQL siap..."
DB_READY=0
for _ in $(seq 1 60); do
    if docker compose exec -T db sh -c 'mysqladmin ping -h 127.0.0.1 -uroot -p"$MYSQL_ROOT_PASSWORD" --silent' >/dev/null 2>&1; then
        DB_READY=1
        break
    fi
    sleep 2
done

if [ "$DB_READY" != "1" ]; then
    echo "[deploy] MySQL tidak siap setelah 2 menit. Cek: docker compose logs db"
    exit 1
fi
echo "[deploy] MySQL siap."

# ---------- 4. Import dump (opsional, untuk data lama) ----------
if [ -n "$IMPORT_SQL" ]; then
    if [ ! -f "$IMPORT_SQL" ]; then
        echo "[deploy] File dump tidak ditemukan: $IMPORT_SQL"
        exit 1
    fi
    echo "[deploy] Import dump: $IMPORT_SQL"
    docker compose exec -T db sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < "$IMPORT_SQL"
    echo "[deploy] Import selesai."
fi

# ---------- 5. Build & jalankan app + web ----------
echo "[deploy] Build & start app + web..."
docker compose up -d --build

echo
echo "=============================================================="
docker compose ps
echo "=============================================================="
IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
echo " Buka: http://${IP:-IP_SERVER}"
echo " Cek API: http://${IP:-IP_SERVER}/up"
echo " Log app: docker compose logs -f app"
echo "=============================================================="

# Hearo — Deployment Ubuntu (Docker Compose)

Satu folder berisi **kode frontend + backend + semua file Docker**. Di server
Ubuntu cukup `git pull` lalu jalankan `./deploy.sh`, tanpa upload file manual.

```
hearo-ubuntu/
├── frontend/        # React + Vite (di-build otomatis oleh Docker)
├── backend/         # Laravel 12 (PHP-FPM)
├── Caddyfile        # serve frontend statis + proxy /api ke Laravel
├── compose.yaml     # db (MySQL 8) + app (PHP-FPM) + web (Caddy)
├── deploy.sh        # build/update + import dump SQL (opsional)
├── .env.example     # contoh konfigurasi
└── README.md
```

## Yang dibutuhkan

- Ubuntu 22.04 / 24.04 (atau distro Linux lain)
- Docker Engine + plugin `docker compose`
- Port **80** terbuka (akses lewat IP server, tanpa domain/HTTPS)
- Git

Install Docker (resmi):

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
# logout lalu login lagi agar grup docker aktif
docker compose version
```

## Upload pertama kali ke Git

Di komputer lokal, dari folder `hearo-ubuntu/`:

```bash
git init -b main
git add .
git commit -m "Hearo deployment bundle"
git remote add origin https://github.com/USER/REPO.git
git push -u origin main
```

> `.env`, `vendor/`, `node_modules/`, `dist/`, `storage/`, dan file `*.sql`
> sudah di-ignore. Jangan commit file rahasia.

## Deploy pertama di Ubuntu

```bash
git clone https://github.com/USER/REPO.git hearo
cd hearo

cp .env.example .env
nano .env
```

Isi yang **wajib** diganti di `.env`:

```env
APP_URL=http://IP_SERVER
DB_PASSWORD=password_db_kuat
DB_ROOT_PASSWORD=password_root_kuat
```

Lalu:

```bash
./deploy.sh
```

Buka:

- Aplikasi: `http://IP_SERVER`
- Cek API: `http://IP_SERVER/up`

### Kalau port 80 sudah dipakai WordPress

Cek dulu:

```bash
sudo ss -ltnp | grep ':80 '
```

Kalau WordPress/Apache/Nginx memakai port 80, **jangan** mematikan WordPress.
Cukup ubah port Hearo di `.env`:

```env
WEB_PORT=8080
APP_URL=http://IP_SERVER:8080
```

Lalu:

```bash
./deploy.sh
```

Akses Hearo di `http://IP_SERVER:8080`. Database & file upload Hearo tetap
terpisah di volume Docker, jadi tidak mengganggu WordPress.

## Import data lama (opsional)

Kalau punya dump MySQL dari cPanel:

```bash
# taruh file dump di folder ini, misal data.sql
./deploy.sh data.sql
```

Atau kalau container sudah jalan:

```bash
docker compose exec -T db sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < data.sql
```

## Update aplikasi

Setelah ada perubahan kode dan sudah di-push ke Git:

```bash
cd hearo
git pull
./deploy.sh
```

`git pull` **tidak** menghapus:

- `.env` (tidak di-track Git),
- database (volume `db_data`),
- file materi/upload (volume `app_storage`).

Kalau hanya mengubah kode dan tidak perlu import SQL, `./deploy.sh` sudah cukup
(otomatis `docker compose up -d --build` + migrasi).

## Perintah harian

```bash
docker compose ps                 # status container
docker compose logs -f app        # log Laravel
docker compose logs -f web        # log Caddy
docker compose restart app        # restart backend
docker compose down               # stop (data tetap aman)
```

## Backup & restore

Backup database:

```bash
docker compose exec -T db sh -c 'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' > backup-$(date +%F).sql
```

Backup file upload (volume):

```bash
docker run --rm -v hearo_app_storage:/data -v "$PWD":/backup alpine \
  tar czf /backup/storage-$(date +%F).tar.gz -C /data .
```

Restore file upload:

```bash
docker run --rm -v hearo_app_storage:/data -v "$PWD":/backup alpine \
  tar xzf /backup/storage-YYYY-MM-DD.tar.gz -C /data
```

## Catatan penting

- **Batas upload materi saat ini 2 MB** (disamakan dengan frontend & backend).
  PHP di image sudah diset `upload_max_filesize=12M` / `post_max_size=12M`,
  jadi kalau nanti mau menaikkan batas, ubah:
  1. `frontend/src/pages/TeacherDashboard.jsx` → `MAX_MATERIAL_FILE_SIZE`
  2. `backend/app/Http/Controllers/Api/MateriController.php` → `max:2048`
  3. (opsional) `backend/Dockerfile` → `upload_max_filesize` / `post_max_size`
- `APP_KEY` dibuat otomatis oleh `deploy.sh` kalau masih kosong.
- Migrasi berjalan otomatis saat container `app` start (`RUN_MIGRATIONS=true`).
- Frontend di-build dengan `VITE_API_BASE_URL=/api` dan base `/`, jadi satu
  domain dengan API.
- Jangan mengubah `API_PREFIX` dari `api` kecuali `Caddyfile` ikut diubah.
- Firewall: pastikan port 80 terbuka, mis. `sudo ufw allow 80/tcp`.

## Optimasi untuk server 1 GB RAM

Realtime di Hearo memakai **polling ringan**, bukan WebSocket/SSE. WebSocket
butuh proses PHP yang hidup terus dan cepat menghabiskan RAM 1 GB. Dengan
polling:

- Frontend cek `/api/sync` tiap **10 detik** saat membuka menu kelas, **30 detik**
  di halaman lain, dan berhenti saat tab tidak aktif/offline.
- `/api/sync` hanya mengirim jumlah & versi konten. Kalau tidak ada perubahan,
  server membalas **304 tanpa body**.
- Hasil `/api/sync` di-cache 5 detik di file, jadi puluhan siswa yang polling
  bersamaan tidak selalu menekan database.
- Data materi/kuis baru diambil ulang kalau versinya berubah, tanpa reload.

Image backend sudah memakai PHP-FPM **ondemand** dengan maksimal **4 worker**,
dan MySQL dibatasi buffer pool 256 MB + performance_schema mati. Untuk
deployment yang `.env`-nya sudah ada (tidak ikut ter-update), ubah manual:

```env
SESSION_DRIVER=file
CACHE_STORE=file
```

lalu jalankan `./deploy.sh` agar container dibuat ulang dengan setelan baru.
Pantau pemakaian dengan `docker stats` atau `free -h`.

## Troubleshooting

| Gejala | Cek |
|---|---|
| `permission denied` saat `docker` | Login ulang setelah `usermod -aG docker $USER` |
| Halaman putih / asset 404 | `docker compose logs web`, pastikan build frontend sukses |
| API 500 | `docker compose logs app`, cek `APP_KEY` dan `.env` |
| DB connection refused | `docker compose ps`, tunggu healthcheck `db` |
| Upload > 2 MB ditolak | Memang batas aplikasi; lihat bagian batas upload di atas |
| Port 80 dipakai WordPress | Set `WEB_PORT=8080` + `APP_URL=http://IP:8080` di `.env`, lalu `./deploy.sh` |
| Build gagal di `apt-get` (exit 100) | Cek `df -h` (disk penuh), `free -h` (RAM), lalu build ulang dengan `docker compose build --no-cache --progress=plain app` untuk melihat error aslinya. Dockerfile sudah memakai IPv4 + retry. |

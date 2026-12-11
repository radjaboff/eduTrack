# EduTrack — VPS Serverga Production Deploy Qo'llanmasi

Ushbu qo'llanma EduTrack CRM tizimini (Frontend + Backend + PostgreSQL) bitta Ubuntu VPS serverga joylashtirish va ko'plab o'quv markazlariga xizmat ko'rsatish uchun mo'ljallangan.

## 1. Server talablari
- **Boshlang'ich (1–15 markaz):** 2 vCPU, 4 GB RAM, 40–80 GB SSD, Ubuntu 22.04/24.04 LTS
- **O'rnatilgan bo'lishi kerak:** Docker & Docker Compose v2

## 2. Loyihani yuklash va `.env` sozlash
```bash
git clone https://github.com/radjaboff/eduTrack.git
cd eduTrack
cp .env.example .env
```

`.env` faylini tahrirlab, kuchli parol va JWT kalitini kiriting:
```env
DB_HOST=db
DB_PORT=5432
DB_NAME=edutrack
DB_USER=edutrack
DB_PASSWORD=<kuchli-baza-paroli>
JWT_SECRET=<openssl rand -base64 32 natijasi>
SUPER_ADMIN_PHONE=+998901234567
SUPER_ADMIN_PASSWORD=<super-admin-paroli>
CORS_ALLOWED_ORIGINS=https://edutrack.uz
WEB_PORT=8080
```

## 3. Konteynerlarni ishga tushirish
```bash
docker compose -f docker-compose.prod.yml up -d --build
```
Tekshirish:
```bash
docker compose -f docker-compose.prod.yml ps
```

## 4. Domen va bepul HTTPS (Nginx + Certbot)
Agar serverda tashqi Nginx + Certbot bo'lsa (`WEB_PORT=8080`), `/etc/nginx/sites-available/edutrack.uz` ichida barcha so'rovlarni `http://127.0.0.1:8080` ga yo'naltirib `sudo certbot --nginx -d edutrack.uz` bajaring.

## 5. Har kungi avtomatik baza backup (Tavsiya etiladi)
```bash
chmod +x scripts/backup-db.sh
crontab -e
```
Har kecha soat 03:00 da backup olish uchun qo'shing:
```cron
0 3 * * * cd /root/eduTrack && ./scripts/backup-db.sh >> /var/log/edutrack-backup.log 2>&1
```

## 6. Yangilanish chiqarish
```bash
git pull origin main
docker compose -f docker-compose.prod.yml up -d --build
```

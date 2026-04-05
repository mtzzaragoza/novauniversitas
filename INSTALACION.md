# NovaUniversitas – Sistema de Permisos Docentes
## Guía Completa de Instalación

---

## REQUISITOS PREVIOS

- Ubuntu 22.04 o 24.04 LTS
- Node.js 20+
- PostgreSQL 14+
- Git

---

## FASE 1 — INSTALACIÓN LOCAL (Ubuntu)

### 1. Preparar el sistema

```bash
sudo apt update && sudo apt upgrade -y
```

### 2. Instalar Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # debe mostrar v20.x.x
```

### 3. Instalar PostgreSQL

```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Crear usuario y base de datos
sudo -u postgres psql << SQL
CREATE USER novauniversitas WITH PASSWORD 'NovaBD2025!';
CREATE DATABASE novauniversitas OWNER novauniversitas;
GRANT ALL PRIVILEGES ON DATABASE novauniversitas TO novauniversitas;
\q
SQL
```

### 4. Instalar Git

```bash
sudo apt install -y git
```

### 5. Clonar / extraer el proyecto

```bash
# Si tienes el ZIP:
unzip novauniversitas.zip -d ~/
cd ~/novauniversitas

# O si lo clonas de un repo:
# git clone https://github.com/tu-usuario/novauniversitas.git
# cd novauniversitas
```

### 6. Instalar dependencias

```bash
npm install
```

### 7. Configurar variables de entorno

```bash
cp .env.example .env
nano .env
```

Llenar **todos** los campos:

```env
# Base de datos
DATABASE_URL="postgresql://novauniversitas:NovaBD2025!@localhost:5432/novauniversitas"

# NextAuth (genera el secreto con: openssl rand -base64 32)
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="pega-aqui-el-secreto-generado"

# SMTP (ejemplo con Gmail)
# Para Gmail: activa "Verificación en dos pasos" y crea una "Contraseña de aplicación"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="tucorreo@gmail.com"
SMTP_PASS="tu-app-password-de-16-caracteres"
EMAIL_FROM="NovaUniversitas <tucorreo@gmail.com>"
```

> **Generar NEXTAUTH_SECRET:**
> ```bash
> openssl rand -base64 32
> ```

### 8. Generar cliente Prisma

```bash
npx prisma generate
```

### 9. Crear tablas en la base de datos

```bash
npx prisma db push
```

### 10. Cargar datos iniciales

```bash
npm run db:seed
```

Esto carga automáticamente:
- Los 3 campus (San Jacinto, Juxtlahuaca, Nopala)
- Las 5 carreras con sus jefaturas
- Todos los profesores titulares y asistentes
- Servicios Escolares de cada campus
- Vice Rectoría y Recursos Humanos

### 11. Iniciar en modo desarrollo

```bash
npm run dev
```

Abre en tu navegador: **http://localhost:3000**

---

## PRIMER ACCESO

1. Ve a `http://localhost:3000/login`
2. Ingresa: `admin@novauniversitas.edu.mx`
3. Recibirás un magic link en el correo SMTP configurado
4. Haz clic en el enlace → accedes al panel admin

---

## CARGAR LOS HORARIOS

Una vez dentro del panel admin:

1. Ve a **"Cargar Horario"** en el menú lateral
2. Arrastra los archivos `.docx` de los horarios
3. Haz clic en **"Procesar e importar"**
4. El sistema detectará automáticamente materias, titulares y asistentes

---

## FASE 2 — SERVIDOR GRATUITO (Railway para pruebas)

### Opción Railway

1. Crea cuenta en [railway.app](https://railway.app)
2. Crea un nuevo proyecto → "Deploy from GitHub Repo"
3. Conecta tu repositorio
4. Agrega una base de datos PostgreSQL desde Railway
5. Copia el `DATABASE_URL` que te da Railway
6. En Variables de entorno, agrega todas las variables del `.env`
7. Railway despliega automáticamente en cada push

### Opción Render

1. Crea cuenta en [render.com](https://render.com)
2. New → Web Service → conecta GitHub
3. Build Command: `npm install && npx prisma generate && npx prisma db push`
4. Start Command: `npm start`
5. Agrega las variables de entorno
6. Crea un PostgreSQL en Render y copia la URL

---

## FASE 3 — SERVIDOR PROPIO (Producción)

### Requisitos del servidor

- Ubuntu 22.04 LTS
- 2 GB RAM mínimo
- Dominio apuntando al servidor

### Instalación en el servidor

```bash
# 1. Instalar lo mismo que en local (Node, PostgreSQL, Git)
# (mismos pasos de Fase 1)

# 2. Instalar Nginx
sudo apt install -y nginx

# 3. Instalar PM2
sudo npm install -g pm2

# 4. Clonar el proyecto en el servidor
git clone https://github.com/tu-usuario/novauniversitas.git /var/www/novauniversitas
cd /var/www/novauniversitas

# 5. Configurar .env (con la URL de producción)
cp .env.example .env
nano .env
# Cambia NEXTAUTH_URL="https://tudominio.com"

# 6. Instalar, generar y migrar
npm install
npx prisma generate
npx prisma db push
npm run db:seed

# 7. Build de producción
npm run build

# 8. Iniciar con PM2
pm2 start npm --name "novauniversitas" -- start
pm2 startup   # para arrancar al reiniciar
pm2 save
```

### Configurar Nginx

```bash
sudo nano /etc/nginx/sites-available/novauniversitas
```

```nginx
server {
    server_name tudominio.com www.tudominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/novauniversitas /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### HTTPS con Let's Encrypt

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d tudominio.com -d www.tudominio.com
# Sigue las instrucciones. Certbot configura HTTPS automáticamente.
```

---

## COMANDOS ÚTILES

```bash
npm run dev          # Desarrollo local
npm run build        # Build de producción
npm start            # Iniciar producción
npm run db:generate  # Regenerar cliente Prisma
npm run db:push      # Aplicar cambios del schema
npm run db:seed      # Cargar datos iniciales
npm run db:studio    # Abrir Prisma Studio (GUI de BD)

pm2 status           # Ver estado del proceso
pm2 logs novauniversitas  # Ver logs en tiempo real
pm2 restart novauniversitas  # Reiniciar
```

---

## CONFIGURACIÓN SMTP (Gmail)

1. En tu cuenta Gmail → Seguridad → Verificación en dos pasos (actívala)
2. Seguridad → Contraseñas de aplicaciones
3. Selecciona "Correo" y "Otro dispositivo" → copia la contraseña de 16 chars
4. Úsala como `SMTP_PASS` en el `.env`

> **Alternativa gratuita:** [Resend.com](https://resend.com) — 3,000 correos/mes gratis, muy fácil de integrar.

---

## ESTRUCTURA DEL PROYECTO

```
novauniversitas/
├── app/
│   ├── login/              → Página de acceso (magic link)
│   ├── solicitud/          → Formulario del profesor
│   ├── admin/
│   │   ├── page.tsx        → Dashboard admin
│   │   ├── titulares/      → CRUD profesores titulares
│   │   ├── asistentes/     → CRUD asistentes de sala
│   │   ├── jefaturas/      → CRUD jefaturas de carrera
│   │   ├── servicios-escolares/ → CRUD SE por campus
│   │   ├── receptores/     → CRUD Vice Rect. y RH
│   │   ├── solicitudes/    → Log histórico de solicitudes
│   │   └── horario/        → Carga de archivos .docx
│   └── api/                → Rutas API (Next.js)
├── lib/
│   ├── db.ts               → Cliente Prisma singleton
│   ├── mailer.ts           → Motor de correos (Nodemailer)
│   ├── detectar-clases.ts  → Lógica de detección automática
│   └── parser-horario.ts   → Parser de archivos .docx
├── components/
│   ├── CrudTabla.tsx       → Componente CRUD reutilizable
│   └── Providers.tsx       → SessionProvider
├── prisma/
│   ├── schema.prisma       → Modelo de datos
│   └── seed.ts             → Datos iniciales
├── middleware.ts            → Protección de rutas por rol
├── auth.ts                  → Configuración NextAuth
└── .env.example             → Plantilla de variables
```

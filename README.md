# Digital Signage

Aplicación full-stack para Cartelería Digital creada con React, Vite, Tailwind CSS, Supabase y Capacitor.

## Requisitos
- Node.js (v18+)

## Configuración de Supabase
1. Crea un proyecto en [Supabase](https://supabase.com).
2. Ve a la sección **SQL Editor** y ejecuta el contenido del archivo `schema.sql` que se encuentra en la raíz del proyecto.
3. En la raíz del proyecto, crea un archivo llamado `.env` y añade tus claves de Supabase:
```env
VITE_SUPABASE_URL=tu_url_de_supabase_aqui
VITE_SUPABASE_ANON_KEY=tu_anon_key_de_supabase_aqui
```

## Desarrollo Web
Instala las dependencias e inicia el servidor local:
```bash
npm install
npm run dev
```
Accede a:
- **Reproductor TV:** `http://localhost:5173/display`
- **Panel de Control:** `http://localhost:5173/admin`

## Exportar a Android TV (APK)
La aplicación utiliza Capacitor para compilar el proyecto web en una aplicación Android nativa.
Necesitas tener instalado [Android Studio](https://developer.android.com/studio).

Pasos para compilar:
1. Generar el "build" web de producción:
```bash
npm run build
```
2. Inicializar el proyecto Android (solo la primera vez):
```bash
npx cap add android
```
3. Sincronizar los archivos web (`dist`) con el proyecto de Android:
```bash
npx cap sync android
```
4. Abrir el proyecto en Android Studio para compilar el `.apk`:
```bash
npx cap open android
```
Desde Android Studio puedes generar tu APK (`Build > Build Bundle(s) / APK(s) > Build APK(s)`).

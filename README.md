# Luis Figueira - Professional Portfolio

Este es el portafolio profesional de Luis Figueira, una aplicación web moderna construida con **React** y **Vite**, diseñada para mostrar experiencia laboral, proyectos y certificaciones. Es una SPA estática que usa **Supabase** directamente desde el navegador para gestionar los mensajes de contacto.

## 🚀 Características Principales

*   **⚡ Frontend Moderno:** Desarrollado con React 19 y Vite para un rendimiento óptimo.
*   **🎨 Tema Dinámico (Dark/Light Mode):** Sistema robusto de cambio de tema con persistencia y detección automática de preferencia del sistema.
*   **🌍 Internacionalización (i18n):** Soporte completo para Español (ES), Inglés (EN) y Portugués (PT).
*   **📱 Diseño Responsivo:** Adaptado perfectamente a móviles (incluyendo fixes específicos para iOS), tablets y escritorio.
*   **📩 Sistema de Contacto Real:** Integración con **Supabase** para almacenamiento persistente de mensajes en producción.
*   **🔔 Notificaciones UI:** Sistema de feedback visual (Toasts) para interacciones del usuario.

## 🛠️ Stack Tecnológico

### Frontend
*   **React:** Librería UI principal.
*   **Vite:** Build tool y servidor de desarrollo.
*   **i18next:** Gestión de traducciones.
*   **CSS Variables:** Para la gestión eficiente de temas (colores, espaciados).
*   **React Router:** Navegación SPA (Single Page Application).

### Backend
*   **Sin servidor propio:** el frontend se comunica directamente con Supabase.
*   **Supabase:** Autenticación y base de datos PostgreSQL (mensajes de contacto, perfiles).

### Despliegue
*   **GitHub Pages** (`.github/workflows/deploy.yml`) y **Vercel** (`vercel.json`).

## 📐 Arquitectura del Proyecto

### Flujo de Datos (Contacto)

```mermaid
sequenceDiagram
    participant User as Usuario
    participant UI as React Frontend
    participant DB as Supabase

    User->>UI: Rellena formulario y envía
    UI->>DB: INSERT into 'messages'
    DB-->>UI: Confirmación
    UI->>User: Muestra Notificación (Success)
```

## 📂 Estructura de Directorios

```text
/
├── src/
│   ├── config/           # Constantes globales
│   ├── components/       # Componentes reutilizables
│   ├── hooks/            # Custom Hooks
│   ├── pages/            # Vistas principales (incluye Admin)
│   ├── i18n/             # Traducciones
│   └── styles/           # Estilos globales
└── supabase_schema.sql   # SQL para configurar la DB
```

## 💻 Instalación y Ejecución

### Requisitos
*   **Node.js 20+** y **npm**.
*   (Opcional) Un proyecto de [Supabase](https://supabase.com) para el formulario de contacto, la autenticación y el panel de administración. Sin él la web funciona, pero esas funciones devuelven "Servicio no disponible".

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
Crea un archivo `.env.local` en la raíz del proyecto (ignorado por git):
```bash
VITE_SUPABASE_URL=https://<tu-proyecto>.supabase.co
VITE_SUPABASE_ANON_KEY=<tu-anon-key>
# Opcional: permite registrarse desde el panel de administración
VITE_ALLOW_SIGNUP=false
```
Para preparar la base de datos, ejecuta el contenido de `supabase_schema.sql` en el SQL Editor de Supabase.

### 3. Iniciar en desarrollo
```bash
npm run dev
```
Abre http://localhost:5173. No hay servidor backend que arrancar: el frontend habla directamente con Supabase.

### 4. Comandos útiles
| Comando | Descripción |
|---------|-------------|
| `npm run build` | Compila para producción en `dist/` (también copia `index.html` a `404.html` para el fallback SPA) |
| `npm run preview` | Sirve localmente la build de producción |
| `npm run lint` | Ejecuta ESLint |

### 5. Despliegue
Las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` deben definirse en el entorno de build (variables de Vercel o variables del repositorio para GitHub Pages). `vercel.json` incluye la reescritura SPA y una CSP que solo permite conexiones a `'self'` y `https://*.supabase.co`.

---
*Desarrollado con asistencia de IA para Luis Figueira.*

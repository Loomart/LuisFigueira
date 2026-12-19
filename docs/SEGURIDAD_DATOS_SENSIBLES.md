# Auditoría de datos sensibles

**Fecha:** 2026-12-19 · **Alcance:** los ficheros de `main` (13.982), los 155 commits de todas las ramas, `.github/workflows`, y la carpeta compartida de archivos del proyecto (capturas, `PLAYER_ACCOUNTS.md` y 15 subidas).

## Resultado

**No hay contraseñas, claves, tokens ni usuarios reales en el repositorio ni en su historial.** Lo único «personal» que hay es lo que la web publica a propósito (portfolio y CV de Luis Figueira).

## Qué se buscó y qué salió

| Búsqueda | Resultado |
|---|---|
| Patrones de claves: JWT/Supabase (`eyJ…`), `sk-`, `ghp_`, `github_pat_`, `AKIA`, `AIza`, `xox`, claves privadas, `sbp_`, `service_role` | 0 coincidencias en los ficheros actuales y en los 155 commits (`git log -G`) |
| Asignaciones `password/secret/api_key/token = "valor"` | 0 coincidencias (excluidos textos de traducción) |
| Ficheros `.env`, `.pem`, `.key`, `.db`, `.csv`, `formularios/`, `*.bkp` | Ninguno versionado, ni en el historial (solo un `.pyc` borrado). `.env*` está en `.gitignore` |
| Claves en CI | `deploy.yml` solo usa `vars.*` (variables, no secretos) de Supabase y proveedores; la clave `anon` de Supabase es pública por diseño y no está en el repo |
| Azure Speech | `generate.py` lee `AZURE_SPEECH_KEY`/`REGION` del entorno; ninguna clave escrita |
| URLs de Supabase con ref del proyecto | Ninguna (la doc usa `<your-project-ref>`) |
| SQL (`supabase/*.sql`) | Sin usuarios, correos ni contraseñas sembrados; solo esquema, RLS y roles |
| IPs, teléfonos, direcciones | Ninguno (solo `localhost` en la doc) |
| Correos en el código | Solo `luisfigueira@outlook.com` (página de contacto) y marcadores `tucorreo@ejemplo.com` |
| Capturas y subidas (carpeta compartida) | Revisadas las de inicio de sesión/cuenta: solo `example.com`; subidas con fotos del juego Rush Hour y una captura de la app, sin datos personales. Imágenes del sitio: sin EXIF (el avatar solo trae «Adobe Fireworks») |

## Datos personales que sí aparecen (públicos a propósito)

- Nombre «Luis Figueira» (cabecera, créditos de Polar Gangsters, política de privacidad).
- Correo `luisfigueira@outlook.com` y enlaces a LinkedIn (`/in/lfigueira`) y GitHub (`Loomart`) en `/contacto`. El mismo correo está como autor en los commits de Git (inevitable en un repo público).
- CV: empresas, centros de estudio y años; «Madrid, España» como ubicación; el dominio `luis-figueira.net`.
- Personajes de ficción (p. ej. «Mr. Maviosso») que no son personas reales. Los apodos de jugadores salen de listas fijas, nunca de texto libre.

## Hallazgo corregido en este PR

- `.vercel/project.json` estaba versionado (ids de proyecto y de equipo de Vercel, `projectId`/`orgId`). **No es un secreto** ni da acceso, pero es un dato de cuenta que no debe estar en el repo: se quita del índice y `.vercel` pasa a `.gitignore`. Sigue en el historial (commit `d39ff4c8`); no hace falta reescribirlo porque no permite acceder a nada.

## Lo que no se puede comprobar desde aquí (hazlo tú)

- Valores de las variables y secretos de GitHub Actions y de Vercel, y el panel de Supabase (usuarios reales, política RLS aplicada de verdad): no son accesibles desde el repo.
- Que `security_fix.sql` y `players.sql` estén ejecutados en el Supabase real.
- Capturas de la carpeta compartida: se revisaron las de cuentas y una muestra del resto, no cada una de las ~400.
- Si alguna vez pegaste una clave en un chat o fichero fuera de Git, no se ve desde aquí.

## Cómo repetirlo

```
git log --all -p -G'(eyJ[A-Za-z0-9_-]{30,}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|PRIVATE KEY)' -- . ':!package-lock.json'
git ls-files | grep -iE '\.env|\.pem|\.key|secret|credential'
```

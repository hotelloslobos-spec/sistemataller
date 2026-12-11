# Taller Control

Sistema web para talleres y lubricentros: clientes, órdenes de trabajo en PDF, alertas de cambio de aceite y envío por WhatsApp.

- **Hosting:** Netlify (plan gratis).
- **Base de datos:** Netlify Blobs (incluido en Netlify). Guarda todo como texto (JSON). No usa Supabase ni otros servicios.
- **Sin build:** HTML + CSS + JavaScript puro, más una sola función (`netlify/functions/api.mjs`).

## Cómo subirlo a Netlify (opción recomendada: GitHub)

1. Creá una cuenta gratis en github.com y un repositorio nuevo (puede ser privado).
2. Subí **todo el contenido de esta carpeta** al repositorio (botón "Add file → Upload files", arrastrás todo).
3. Entrá a app.netlify.com → **Add new project → Import an existing project → GitHub** → elegí el repositorio.
4. No cambies nada en la configuración (ya viene en `netlify.toml`) → **Deploy**.
5. Cuando termine, abrí la dirección `https://algo.netlify.app`. Podés cambiarle el nombre en *Project configuration → Change project name* (ej: `tallercontrol.netlify.app`).

> ⚠️ **No uses "arrastrar y soltar" (Netlify Drop):** de esa forma no se publica la función y el sistema no anda.

### Alternativa sin GitHub (con la consola)
Con Node.js instalado, desde esta carpeta:
```
npm install
npx netlify-cli login
npx netlify-cli deploy --prod
```

## Primer uso

1. Al abrir el sitio por primera vez te pide crear la cuenta de **administrador**.
2. Como administrador, en **Talleres → Nuevo taller** creás un usuario y una contraseña para cada lubricentro.
3. Cada taller entra con su usuario y ve **solamente sus datos**. En **Ajustes** carga el logo, las direcciones, el color y los mensajes de WhatsApp.
4. Desde el panel de administrador podés **suspender** un taller (por ejemplo, si deja de pagar), cambiarle la clave o borrarlo.

## Cómo funciona

- **Alertas:** cada orden tiene "Avisar al cliente en X días" (30/60/90/120/180 o lo que quieras). Cuando se cumple el plazo, el cliente aparece en **Alertas** y en el Inicio. Al tocar **Avisar** se abre WhatsApp Web (en la compu) o la app (en el celular) con el mensaje ya escrito, y el cliente queda marcado como "avisado". Cuando se le carga una orden nueva, el contador vuelve a empezar.
- **Orden de trabajo / PDF:** el PDF se arma en el momento en el navegador y **no se guarda en el sistema** (solo se guardan los datos de texto de la orden). El sistema es privado: no hay links ni páginas públicas.
  - **Enviar PDF por WhatsApp (computadora):** descarga el PDF y abre el chat del cliente en WhatsApp Web o WhatsApp Escritorio (lo que elijas la primera vez; se cambia desde el menú) con el mensaje escrito. Arrastrás el PDF al chat y enviás.
  - **Compartir… (computadora con Windows/Mac):** abre el menú Compartir del sistema con el PDF adjunto; si WhatsApp Escritorio está instalado aparece ahí.
  - **En el celular:** abre directamente el menú de compartir con el PDF adjunto → WhatsApp → contacto.
- **Copia de seguridad:** en Ajustes se pueden bajar todos los datos (JSON) o los clientes en CSV para Excel.

## Créditos de Netlify

El plan Free trae 300 créditos por mes. Lo que más gasta es **cada publicación nueva** (15 créditos por deploy), así que conviene no estar subiendo cambios todo el tiempo. El uso diario (entrar, guardar clientes, generar órdenes) gasta muy poco: el PDF se arma en el navegador, no en el servidor. Si alguna vez se terminaran los créditos, Netlify pausa el sitio hasta el mes siguiente; **no cobra nada** en el plan gratis.

## Teléfonos y WhatsApp
Para Argentina el prefijo es `549` (se configura en Ajustes). Cargá los teléfonos con código de área y sin 0 ni 15, por ejemplo `11 2345 6789`.

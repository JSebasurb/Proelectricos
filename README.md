# Proeléctricos Popayán · Sitio web

Centro de servicio autorizado DEWALT con más de 20 años de experiencia. Sitio estático (HTML + CSS + JS), sin compilación ni dependencias.

## Estructura (medallón)

```
proelectricos-popayan/
├── index.html              ← página única (rutas por #hash)
├── 404.html                ← redirige al inicio
├── manifest.webmanifest    ← app instalable (nombre, íconos, accesos directos)
├── sw.js                   ← service worker: abre rápido y funciona sin señal
├── robots.txt · sitemap.xml ← SEO: indexación y mapa del sitio
├── tools/set-url.sh        ← cambia la URL de ejemplo por la tuya
├── .nojekyll               ← evita el procesado de Jekyll en GitHub Pages
├── css/
│   ├── base.css            ← estilos base (tipografía, tarjetas, formularios, tablas…)
│   ├── medallon.css        ← capa visual medallón (hero, hub radial, medallas)
│   ├── movil.css           ← menú hamburguesa, título corto, hero dinámico, sello +20 años
│   └── admin.css           ← cuenta de usuario y panel interno
├── js/
│   ├── app.js              ← CONFIG, catálogo, calculadoras, garantías, cotización, idioma
│   ├── menu-hero.js        ← menú hamburguesa y hero rotativo
│   ├── data.js             ← CAPA DE DATOS: adaptadores local (demo) y API REST
│   ├── admin.js            ← cuenta de usuario, favoritos, panel interno (#admin), fotos de productos
│   └── pwa.js              ← registra el service worker y el botón "Instalar app"
└── assets/img/
    ├── logo-medallon.webp  ← logo recortado en círculo, fondo transparente
    ├── logo-original.webp  ← logo original sin recortar
    ├── og-image.png        ← imagen al compartir en WhatsApp/Facebook (1200×630)
    ├── favicon.webp
    └── icon-180.png
```

## Antes de publicar

Edita el bloque `CONFIG` al inicio de `js/app.js`:

- `whatsapp`: tu número real (57 + 10 dígitos, sin + ni espacios). Hoy es un número de ejemplo.
- `nit`: tu NIT real.
- `csvInventario` / `csvGarantias` (opcional): enlaces CSV publicados desde Google Sheets.

El horario de atención está en `HORARIO` (mismo archivo) y alimenta el estado "Abierto ahora" y el mensaje del hero.

## Registro de usuarios y panel interno (solo frontend)

- **Registro / ingreso:** botón de usuario en la cabecera (en celular, dentro del menú hamburguesa). Pide nombre, correo, celular, tipo de cliente, contraseña y aceptación del tratamiento de datos (Ley 1581 de 2012).
- **Panel interno oculto:** no aparece en ningún menú. Se abre con la dirección `#admin` (por ejemplo `https://tu-sitio/#admin`), tocando el símbolo `©` del pie de página, o con 5 toques rápidos al logo del pie. La primera vez pide crear una clave de administrador.
- **Qué permite:** inventario (nuevo, editar, ocultar, restablecer, importar y exportar CSV), usuarios registrados (listar, exportar, eliminar), configuración de la base de datos, respaldo en JSON y un esquema SQL sugerido.
- **Cómo se refleja en el sitio:** los precios, el stock y los productos nuevos o ocultos del panel se aplican al catálogo público.

**Modo demo:** como todavía no hay base de datos, todo se guarda en el `localStorage` del navegador (solo en ese equipo). Las claves se guardan con sal + SHA-256, pero **eso no es seguridad real**: cualquiera con acceso al navegador puede leer o cambiar los datos. No uses el modo demo para datos reales de clientes.

**Conectar la base de datos real:** todo el sitio habla con el objeto `DB` de `js/data.js`. Implementa en el adaptador `remote` (o agrega uno nuevo) los endpoints indicados y, desde el panel → *Base de datos*, elige "API REST" y escribe la URL. La autenticación, los permisos y la validación deben hacerse **en el servidor**; ocultar el enlace no protege nada. Opciones típicas: Supabase, Firebase, o una API propia con PostgreSQL (ver pestaña *Esquema*).

## App instalable (PWA)

El sitio se puede instalar en el celular y abre rápido, incluso con mala señal.
- **Android / Chrome:** aparece "Instalar app" en el menú hamburguesa (o usa el menú del navegador → *Instalar aplicación*).
- **iPhone / Safari:** botón *Compartir* → *Agregar a pantalla de inicio*.
- Requiere HTTPS (GitHub Pages ya lo tiene). Cuando subas cambios, **cambia `VERSION` en `sw.js`** (por ejemplo `pe-v2`) para que los equipos descarguen la versión nueva.

## Cuenta, favoritos y fotos

- Con una cuenta iniciada, los formularios de garantía, repuestos y contacto se rellenan con tu nombre y celular, y tus favoritos, lista de cotización y herramientas guardadas quedan ligados a la cuenta. En equipos compartidos, al cerrar sesión se limpian los datos personales del equipo.
- Los productos se marcan como favoritos con el corazón y aparecen en el filtro "Favoritos" del catálogo.
- En el panel interno cada producto puede llevar una foto (se reduce a 480 px y se guarda dentro del navegador en modo demo). En modo demo el espacio es limitado (unos 5 MB): con muchas fotos conviene conectar la base de datos o un almacenamiento de imágenes.

## SEO (importante: configura tu URL)

El sitio ya incluye título y descripción, etiquetas Open Graph y Twitter, URL canónica, datos estructurados de negocio local (JSON-LD), `robots.txt`, `sitemap.xml` e imagen para compartir.

Las URLs vienen con una dirección de ejemplo. Cuando sepas tu URL final, ejecútalo una vez:

```bash
./tools/set-url.sh https://TU-USUARIO.github.io/proelectricos-popayan/
```

(o busca y reemplaza `https://TU-USUARIO.github.io/proelectricos-popayan/` en `index.html`, `robots.txt` y `sitemap.xml`).

Después:
1. Crea o reclama tu ficha en **Google Business Profile** con la misma dirección y horario, y enlaza el sitio. Es lo que más ayuda a aparecer en "servicio DEWALT Popayán".
2. Registra el sitio en **Google Search Console** y envía el `sitemap.xml`.
3. En `index.html`, dentro del bloque JSON-LD, agrega `"telephone": "+57..."` con tu teléfono real.

Notas: Google solo lee `robots.txt` en la raíz de un dominio, así que funciona del todo con dominio propio o un sitio de usuario (`usuario.github.io`); en un sitio de proyecto no hace daño, pero conviene enviar el sitemap manualmente. Además, el sitio es de una sola página con secciones por `#hash`, por lo que Google lo indexa como una única página.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub (por ejemplo `proelectricos-popayan`).
2. Sube **el contenido** de esta carpeta a la raíz del repositorio (que `index.html` quede en la raíz).
3. En el repositorio: **Settings → Pages → Build and deployment**.
4. En *Source* elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
5. En uno o dos minutos el sitio estará en `https://TU-USUARIO.github.io/proelectricos-popayan/`.

Con Git en la terminal:

```bash
git init
git add .
git commit -m "Sitio Proeléctricos Popayán"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/proelectricos-popayan.git
git push -u origin main
```

Para usar un dominio propio, agrega un archivo `CNAME` con el dominio y configúralo en *Settings → Pages*.

## Ver en local

```bash
python3 -m http.server 8000
```

y abre http://localhost:8000

# BaraTodos — Página web (antes "Todo a 20")

Tienda online de **BaraTodos** (todo a $20.000): diseño oscuro tipo cine, catálogo por género (Mujer, Hombre, Unisex) y categoría, "Lo nuevo", carrito con cupón de descuento que envía el pedido armado por WhatsApp, cupón de bienvenida del 20% que guarda nombre y WhatsApp del cliente, formulario para mayoristas y panel de administrador (prendas, fotos con quitado de fondo por IA, cupones, clientes, mayoristas y accesos).

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La tienda (lo que ven los clientes) |
| `admin.html` | Panel de administrador (login, agregar/editar prendas, contactos mayoristas, líneas) |
| `js/config.js` | **Lo único que tienes que editar**: claves de Supabase, WhatsApp, mínimo mayorista |
| `img/bt/` | Fotos de las prendas recortadas con IA (fondo transparente, 800×1000) |
| `css/bt.css`, `js/app.js` | Estilos y lógica de la tienda BaraTodos |
| `data/productos.json` | Catálogo inicial (se usa en modo demo) |
| `supabase/01_esquema.sql` | Crea las tablas, la seguridad y el espacio de fotos |
| `supabase/02_catalogo_inicial.sql` | Carga las 89 prendas iniciales |

Sin configurar Supabase la página funciona en **modo demo**: se ve todo, el carrito y WhatsApp funcionan, pero lo que agregues en el admin solo queda en tu navegador.

## Conectar Supabase (10 minutos)

1. Entra a <https://supabase.com> → **New project** (nombre: `todo-a-20`, región: la más cercana, ej. East US).
2. Ve a **SQL Editor** → pega todo `supabase/01_esquema.sql` → **Run**.
   - Antes de correrlo, revisa al final el correo del administrador (`insert into public.admins ...`).
3. Pega `supabase/02_catalogo_inicial.sql` → **Run**.
4. Ve a **Authentication → Users → Add user → Create new user** con ese mismo correo y una contraseña. Marca *Auto Confirm User*.
5. (Recomendado) **Authentication → Sign In / Providers** → desactiva *Allow new users to sign up*, para que nadie más cree cuentas.
6. Ve a **Project Settings → API** y copia `Project URL` y la `anon public key` en `js/config.js`.

## Publicarla gratis en internet

Opción fácil: **Cloudflare Pages** (ya tienes cuenta por camiloscode.top)
1. Cloudflare → Workers & Pages → Create → Pages → **Upload assets**.
2. Arrastra esta carpeta completa. Te da un link tipo `todo-a-20.pages.dev`.
3. Si quieres, en *Custom domains* conecta `todoa20.camiloscode.top` o un dominio propio.

Cada vez que cambies archivos (no prendas), vuelve a subir la carpeta. **Las prendas nuevas no requieren volver a subir nada**: se agregan desde `admin.html`.

## Uso diario (administrador)

- Entra a `tusitio/admin.html` con tu correo y contraseña.
- **+ Agregar prenda** → toma la foto con el celular → nombre, categoría → Guardar. Sale de una vez en la tienda y en "Lo nuevo".
- Botones rápidos por prenda: **Nuevo** (sale en "Lo nuevo"), **Visible/Oculta**, **Agotado**.
- Pestaña **Mayoristas**: lista de personas que pidieron precio por mayor, con link directo a su WhatsApp.
- Pestaña **Líneas y precios**: ya está creada "Premium 1.1 alto gramaje" (inactiva). Al activarla aparece como pestaña en la tienda con su propio precio.

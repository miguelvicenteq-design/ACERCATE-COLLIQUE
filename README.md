# 🛒 Acércate Collique · Sistema de Minimarket

Sistema web de **ventas, compras e inventario** para un minimarket, con inicio de sesión por roles. Está hecho solo con **HTML, CSS y JavaScript puro**: no necesita servidor, base de datos ni instalar nada.

## ✨ Funciones

| Módulo | Qué hace |
|---|---|
| 🔐 Inicio de sesión | Usuarios con rol **Administrador** y **Cajero** |
| 📊 Dashboard | Indicadores, meta mensual, gráficos, últimas ventas y productos sin movimiento |
| 🛍️ Productos | Alta, edición y eliminación con foto, precio de compra/venta y stock |
| 🏷️ Categorías | Crear, renombrar y eliminar |
| 🧾 Ventas (Caja) | Punto de venta con carrito; también permite crear un producto nuevo desde la caja |
| 💳 Pagos | Resumen de pagos del día |
| 📄 Boletas | Boletas imprimibles y envío por WhatsApp |
| 📦 Inventario | Control de stock y ajuste por conteo físico con motivo |
| 👥 Clientes / 🚚 Proveedores | Registro y consulta |
| 🔐 Cierre de caja | Cuadre de caja del turno |
| 📈 Reportes | Reportes de ventas (solo administrador) |
| ⚙️ Configuración | Datos del negocio, logo y copia de seguridad (solo administrador) |

## 🚀 Cómo usarlo

### Opción 1: abrirlo en tu computadora
1. Descarga o clona este repositorio.
2. Haz doble clic en `index.html`.

### Opción 2: publicarlo gratis con GitHub Pages
1. En tu repositorio ve a **Settings → Pages**.
2. En **Build and deployment**, elige **Deploy from a branch**.
3. Selecciona la rama `main` y la carpeta `/ (root)` y pulsa **Save**.
4. En uno o dos minutos tendrás tu sistema en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`.

## 🔑 Usuarios de demostración

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `admin123` |
| Cajero | `cajero` | `cajero123` |

> ⚠️ Son credenciales de **demostración**. Cámbialas antes de usar el sistema con datos reales.

## 💾 ¿Dónde se guardan los datos?

Todo se guarda **en el navegador** del equipo donde se usa (`localStorage` para los datos e `IndexedDB` para las imágenes). Esto significa que:

- Los datos **no se comparten** entre computadoras o navegadores distintos.
- Si borras los datos del navegador, se pierden.
- Haz **copias de seguridad** con regularidad desde **Configuración**.

Subir el proyecto a GitHub guarda el **código**, no los datos de ventas de tu negocio.

## 📁 Estructura del proyecto

```
├── index.html            # Página principal
├── css/
│   └── styles.css        # Estilos e identidad visual
├── js/
│   ├── config.js         # Ruta del logo
│   ├── db.js             # Persistencia (localStorage + IndexedDB)
│   ├── seed.js           # Datos de demostración
│   ├── core.js           # Núcleo: sesión, menú, rutas, utilidades
│   ├── pages-catalogo.js # Productos, categorías e inventario
│   ├── pages-caja.js     # Ventas, pagos, boletas, clientes, cierre, reportes, configuración
│   └── pages-extra.js    # Dashboard ampliado y mejoras
└── img/
    └── logo.png
```

Los scripts se cargan en ese orden desde `index.html`; mantén el orden si agregas archivos.

## 🛠️ Tecnologías

HTML5 · CSS3 · JavaScript (ES6+) · localStorage · IndexedDB

## 📄 Licencia

Agrega aquí la licencia que prefieras (por ejemplo MIT) o déjalo como proyecto académico/personal.

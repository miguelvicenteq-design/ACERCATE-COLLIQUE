/* ============================================================
   core.js — Núcleo de la aplicación
   Utilidades, sesión, modales, enrutador, permisos,
   dashboard y registro de acciones (botones, formularios, búsquedas).
   ============================================================ */

/* ---------- Estado temporal (en memoria, no se guarda) ---------- */
const S = { usuario: null, carrito: [], clienteVenta: '', fotoPendiente: null, logoPendiente: null };
let RUTA_ACTUAL = 'dashboard';

/* ---------- Registros de acciones ----------
   ACCIONES:    <button data-action="nombre">  → ACCIONES.nombre(elemento, evento)
   FORMULARIOS: <form data-form="nombre">      → FORMULARIOS.nombre(formulario)
   BUSQUEDAS:   <input data-live="nombre">     → se ejecuta al escribir
   CAMBIOS:     <input data-change="nombre">   → se ejecuta al cambiar (archivos)
   VISTAS:      ruta → función que devuelve HTML
*/
const ACCIONES = {};
const FORMULARIOS = {};
const BUSQUEDAS = {};
const CAMBIOS = {};
const VISTAS = {};

/* ---------- Rutas, permisos y datos auxiliares ---------- */
const RUTAS = {
  dashboard:     { titulo: 'Dashboard',        icono: '📊', roles: ['admin'] },
  productos:     { titulo: 'Productos',        icono: '🛍️', roles: ['admin'] },
  categorias:    { titulo: 'Categorías',       icono: '🏷️', roles: ['admin'] },
  ventas:        { titulo: 'Ventas (Caja)',    icono: '🧾', roles: ['admin', 'cajero'] },
  pagos:         { titulo: 'Pagos',            icono: '💳', roles: ['admin'] },
  boletas:       { titulo: 'Boletas',          icono: '📄', roles: ['admin', 'cajero'] },
  inventario:    { titulo: 'Inventario',       icono: '📦', roles: ['admin'] },
  clientes:      { titulo: 'Clientes',         icono: '👥', roles: ['admin', 'cajero'] },
  proveedores:   { titulo: 'Proveedores',      icono: '🚚', roles: ['admin'] },
  cierre:        { titulo: 'Cierre de caja',   icono: '🔐', roles: ['admin', 'cajero'] },
  reportes:      { titulo: 'Reportes',         icono: '📈', roles: ['admin'] },
  configuracion: { titulo: 'Configuración',    icono: '⚙️', roles: ['admin'] }
};

const METODOS = [
  { id: 'efectivo', nombre: 'Efectivo', icono: '💵' },
  { id: 'tarjeta',  nombre: 'Tarjeta',  icono: '💳' },
  { id: 'yape',     nombre: 'Yape',     icono: '📱' },
  { id: 'plin',     nombre: 'Plin',     icono: '📲' }
];

/* ---------- Atajos de selección y datos ---------- */
const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const leer = (clave, porDefecto) => DB.get(clave, porDefecto);
const guardar = (clave, valor) => DB.set(clave, valor);

/* ---------- Utilidades ---------- */
/** Escapa texto para insertarlo de forma segura en HTML. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Formatea un número como soles: S/ 0.00 */
const soles = n => 'S/ ' + Number(n || 0).toFixed(2);
const pad = n => String(n).padStart(2, '0');
/** Fecha local en formato AAAA-MM-DD (evita el desfase de UTC). */
const diaLocal = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const diaDe = iso => diaLocal(new Date(iso));
const fmtFecha = iso => new Date(iso).toLocaleString('es-PE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
});
const sumar = arr => arr.reduce((a, b) => a + b, 0);
const redondear = n => Math.round(n * 100) / 100;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/** Verifica que un valor sea un número mayor o igual a 0 (no vacío). */
const positivo = v => v !== '' && v !== null && v !== undefined && !isNaN(Number(v)) && Number(v) >= 0;
const nombreMetodo = id => (METODOS.find(m => m.id === id) || {}).nombre || id;
const emojiCat = cat => EMOJI_CATEGORIA[cat] || '📦';
/** Opciones <option> con las categorías guardadas. */
function opcionesCategorias(seleccionada = '', incluirTodas = false) {
  const cats = leer('categorias', CATEGORIAS_BASE);
  return (incluirTodas ? '<option value="">Todas las categorías</option>' : '') +
    cats.map(c => `<option ${c === seleccionada ? 'selected' : ''}>${esc(c)}</option>`).join('');
}

/* ---------- Notificaciones ---------- */
/** Muestra un mensaje breve. tipo: 'ok' | 'error' */
function toast(msg, tipo = 'ok') {
  const el = document.createElement('div');
  el.className = 'toast ' + tipo;
  el.textContent = msg;
  $('#toast-root').appendChild(el);
  setTimeout(() => el.classList.add('salir'), 2600);
  setTimeout(() => el.remove(), 3000);
}

/* ---------- Modales ---------- */
/** Abre un modal con título y contenido HTML. onMount se ejecuta después de pintarlo. */
function abrirModal(titulo, html, onMount) {
  $('#modal-root').innerHTML = `
    <div class="overlay" id="overlay">
      <div class="modal card-anim" role="dialog" aria-modal="true">
        <div class="modal-head"><h3>${titulo}</h3><button class="icon-btn" data-cerrar aria-label="Cerrar">✕</button></div>
        <div class="modal-body">${html}</div>
      </div>
    </div>`;
  const ov = $('#overlay');
  // Cierra al tocar el fondo o el botón ✕ / [data-cerrar]
  ov.addEventListener('click', e => {
    if (e.target === ov || e.target.closest('[data-cerrar]')) cerrarModal();
  });
  if (onMount) onMount(ov);
  const primero = ov.querySelector('input:not([type=radio]):not([type=file]),select');
  if (primero) primero.focus();
  return ov;
}
function cerrarModal() { $('#modal-root').innerHTML = ''; }

/** Pide confirmación antes de una acción destructiva. Resuelve true/false. */
function confirmar(mensaje) {
  return new Promise(resolve => {
    abrirModal('⚠️ Confirmar', `
      <p>${esc(mensaje)}</p>
      <div class="form-actions">
        <button class="btn btn-ghost" data-no>Cancelar</button>
        <button class="btn btn-danger" data-si>Sí, continuar</button>
      </div>`, ov => {
      ov.querySelector('[data-si]').onclick = () => { cerrarModal(); resolve(true); };
      ov.querySelector('[data-no]').onclick = () => { cerrarModal(); resolve(false); };
    });
  });
}

/* ---------- Descarga de archivos ---------- */
function descargar(blob, nombre) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
/** Convierte un Blob en texto data:URL (para la copia de seguridad). */
function blobABase64(blob) {
  return new Promise(resolve => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.readAsDataURL(blob);
  });
}

/* ---------- Imágenes (IndexedDB) ---------- */
/** Carga desde IndexedDB las fotos de todos los elementos [data-img]. */
async function cargarImagenesDeProductos() {
  for (const nodo of $$('[data-img]')) {
    const blob = await DB.leerImagen(nodo.dataset.img);
    if (blob) {
      nodo.innerHTML = '';
      const img = new Image();
      img.src = URL.createObjectURL(blob);
      img.alt = '';
      nodo.appendChild(img);
    }
  }
}
/** Pone el logo guardado (o assets/logo.png) en todas las imágenes de logo. */
async function aplicarLogo() {
  const blob = await DB.leerImagen('logo');
  const src = blob ? URL.createObjectURL(blob) : LOGO_URI;
  $$('img.logo-img, img[data-logo]').forEach(img => { img.src = src; });
}

/* ---------- Animaciones ---------- */
/** Anima los números [data-count] subiendo de 0 hasta su valor. */
function animarContadores() {
  $$('[data-count]').forEach(el => {
    const fin = Number(el.dataset.count);
    const dinero = 'money' in el.dataset;
    const dur = 900, t0 = performance.now();
    const paso = t => {
      const p = Math.min((t - t0) / dur, 1);
      const v = fin * (1 - Math.pow(1 - p, 3));  // curva de desaceleración
      el.textContent = dinero ? soles(v) : Math.round(v);
      if (p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
}
/** Lanza confeti de colores del logo. */
function confetti() {
  const colores = ['#E31B23', '#1273E6', '#FFC20E', '#F7861E', '#1E9E2B'];
  const raiz = $('#confetti-root');
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('i');
    p.className = 'confetti';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colores[i % colores.length];
    p.style.animationDelay = Math.random() * 0.4 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    raiz.appendChild(p);
  }
  setTimeout(() => { raiz.innerHTML = ''; }, 3200);
}

/* ---------- Datos iniciales ---------- */
/** Crea usuarios, categorías, configuración y productos de ejemplo la primera vez. */
async function inicializarDatos() {
  if (leer('inicializado', false)) return;
  guardar('usuarios', [
    { usuario: 'admin',  clave: 'admin123',  rol: 'admin',  nombre: 'Administrador' },
    { usuario: 'cajero', clave: 'cajero123', rol: 'cajero', nombre: 'Cajero 1' }
  ]);
  guardar('categorias', CATEGORIAS_BASE);
  guardar('config', {
    nombre: 'Acércate Collique',
    eslogan: 'Buscamos lo mejor para ti',
    ruc: '20000000000',            // ← cambiar por el RUC real
    direccion: 'Collique, Comas, Lima',
    telefono: '999 999 999'        // ← cambiar por el teléfono real
  });
  guardar('correlativo', 0);
  guardar('ventas', []);
  guardar('movimientos', []);
  guardar('clientes', []);
  guardar('proveedores', []);
  guardar('cierres', []);
  guardar('caja', null);
  await seedProductos();
  guardar('inicializado', true);
}

/* ---------- Inicio de sesión ---------- */
function vistaLogin() {
  return `
  <div class="login-wrap">
    <div class="login-card card-anim">
      <div class="sol-deco" aria-hidden="true"></div>
      <img class="logo-img login-logo" src="${LOGO_URI}" alt="Acércate Collique">
      <p class="lema">Buscamos lo mejor para ti</p>
      <form data-form="login" class="form-stack" novalidate>
        <label>Usuario<input name="usuario" autocomplete="username" required></label>
        <label>Contraseña<input name="clave" type="password" autocomplete="current-password" required></label>
        <button class="btn btn-primary btn-block" type="submit">Ingresar</button>
      </form>
      <div class="demo-box">
        <p>Cuentas de demostración</p>
        <button class="btn btn-amarillo btn-block" data-action="demo" data-u="admin">👑 Entrar como administrador</button>
        <button class="btn btn-azul btn-block" data-action="demo" data-u="cajero">🧾 Entrar como cajero</button>
        <small>admin / admin123 · cajero / cajero123</small>
      </div>
    </div>
  </div>`;
}

FORMULARIOS.login = form => {
  const usuario = form.elements.usuario.value.trim();
  const clave = form.elements.clave.value;
  if (!usuario || !clave) return toast('Completa usuario y contraseña', 'error');
  const u = leer('usuarios', []).find(x => x.usuario === usuario && x.clave === clave);
  if (!u) return toast('Usuario o contraseña incorrectos', 'error');
  iniciarSesion(u);
};

ACCIONES.demo = el => {
  const u = leer('usuarios', []).find(x => x.usuario === el.dataset.u);
  if (u) iniciarSesion(u);
};

/** Guarda la sesión y entra a la pantalla de inicio de su rol. */
function iniciarSesion(u) {
  S.usuario = { usuario: u.usuario, rol: u.rol, nombre: u.nombre };
  guardar('sesion', S.usuario);
  location.hash = '#/' + (u.rol === 'admin' ? 'dashboard' : 'ventas');
  enrutar();
  toast('Bienvenido, ' + u.nombre + ' 👋');
}

ACCIONES.logout = () => {
  S.usuario = null;
  S.carrito = [];
  DB.remove('sesion');
  location.hash = '';
  enrutar();
};

/* ---------- Enrutador y layout ---------- */
/** Decide qué pantalla mostrar según la sesión y la ruta (#/nombre). */
function enrutar() {
  const login = $('#login-screen'), app = $('#app');
  if (!S.usuario) {
    app.classList.add('hidden');
    login.classList.remove('hidden');
    login.innerHTML = vistaLogin();
    aplicarLogo();
    return;
  }
  login.classList.add('hidden');
  app.classList.remove('hidden');

  const inicio = S.usuario.rol === 'admin' ? 'dashboard' : 'ventas';
  let ruta = location.hash.replace(/^#\/?/, '') || inicio;
  if (!RUTAS[ruta]) ruta = inicio;

  // Control de permisos por rol
  if (!RUTAS[ruta].roles.includes(S.usuario.rol)) {
    toast('Tu perfil de cajero no tiene acceso a esa sección', 'error');
    location.hash = '#/' + inicio;
    return;
  }
  RUTA_ACTUAL = ruta;
  renderLayout();
}

/** Pinta la barra lateral, el título y la vista actual. */
function renderLayout() {
  const r = RUTAS[RUTA_ACTUAL];
  const cfg = leer('config', {});
  $('#marca-texto').textContent = cfg.nombre || 'Acércate Collique';
  $('#lema-texto').textContent = cfg.eslogan || 'Buscamos lo mejor para ti';
  $('#usuario-info').textContent = `${S.usuario.nombre} · ${S.usuario.rol === 'admin' ? 'Administrador' : 'Cajero'}`;
  $('#menu').innerHTML = Object.entries(RUTAS)
    .filter(([, x]) => x.roles.includes(S.usuario.rol))
    .map(([k, x]) => `<a href="#/${k}" class="${k === RUTA_ACTUAL ? 'activo' : ''}"><span>${x.icono}</span>${x.titulo}</a>`)
    .join('');
  $('#main').innerHTML = `
    <h1 class="titulo-vista"><span>${r.icono}</span>${r.titulo}</h1>
    <div id="vista-contenido"></div>`;
  refrescar();
  aplicarLogo();
}

/** Vuelve a pintar solo el contenido de la vista actual (sin perder el menú). */
function refrescar() {
  const cont = $('#vista-contenido');
  if (!cont) return;
  cont.innerHTML = VISTAS[RUTA_ACTUAL]();
  cargarImagenesDeProductos();
  animarContadores();
}

/* ---------- Dashboard ---------- */
VISTAS.dashboard = () => {
  const ventas = leer('ventas', []).filter(v => v.estado !== 'anulada');
  const prods = leer('productos', []);
  const hoyK = diaLocal(new Date());
  const mesK = hoyK.slice(0, 7);
  const totalHoy = sumar(ventas.filter(v => diaDe(v.fecha) === hoyK).map(v => v.total));
  const totalMes = sumar(ventas.filter(v => diaDe(v.fecha).startsWith(mesK)).map(v => v.total));
  const nHoy = ventas.filter(v => diaDe(v.fecha) === hoyK).length;

  // Ventas de los últimos 7 días para el gráfico
  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = diaLocal(d);
    dias.push({
      etiqueta: d.toLocaleDateString('es-PE', { weekday: 'short' }),
      total: sumar(ventas.filter(v => diaDe(v.fecha) === k).map(v => v.total))
    });
  }
  const max = Math.max(...dias.map(d => d.total), 1);

  // Productos más vendidos (por unidades)
  const conteo = {};
  ventas.forEach(v => v.items.forEach(it => { conteo[it.nombre] = (conteo[it.nombre] || 0) + it.cant; }));
  const top = Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const bajos = prods.filter(p => p.stock <= p.minimo);

  return `
    <div class="grid-4">
      <div class="card stat c-rojo lift"><span class="stat-ico">💰</span><small>Ventas de hoy</small><strong data-count="${totalHoy}" data-money>S/ 0.00</strong></div>
      <div class="card stat c-azul lift"><span class="stat-ico">📅</span><small>Ventas del mes</small><strong data-count="${totalMes}" data-money>S/ 0.00</strong></div>
      <div class="card stat c-verde lift"><span class="stat-ico">🧾</span><small>Notas emitidas hoy</small><strong data-count="${nHoy}">0</strong></div>
      <div class="card stat c-naranja lift"><span class="stat-ico">⚠️</span><small>Productos con poco stock</small><strong data-count="${bajos.length}">0</strong></div>
    </div>
    <div class="grid-2">
      <section class="card">
        <h2>📊 Ventas de los últimos 7 días</h2>
        <div class="grafico">
          ${dias.map((d, i) => `
            <div class="barra-col">
              <span class="barra-val">${d.total ? soles(d.total) : ''}</span>
              <div class="barra b${i % 5}" style="height:${Math.max(d.total / max * 170, 4)}px"></div>
              <small>${d.etiqueta}</small>
            </div>`).join('')}
        </div>
      </section>
      <section class="card">
        <h2>🏆 Productos más vendidos</h2>
        ${top.length
          ? `<ol class="top-list medallas">${top.map(([n, c]) => `<li><span>${esc(n)}</span><b>${c} u.</b></li>`).join('')}</ol>`
          : '<div class="vacio">Aún no hay ventas registradas</div>'}
      </section>
    </div>
    <section class="card">
      <h2>🚨 Alertas de poco stock</h2>
      ${bajos.length
        ? `<ul class="top-list">${bajos.map(p => `<li><span>⚠️ ${esc(p.nombre)}</span><b class="stock-bajo">${p.stock} / mín. ${p.minimo}</b></li>`).join('')}</ul>`
        : '<div class="vacio">✅ Todo el stock está en orden</div>'}
    </section>`;
};

/* ---------- Inicio de la aplicación ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  await inicializarDatos();
  S.usuario = leer('sesion', null);

  window.addEventListener('hashchange', enrutar);

  // Botones con data-action
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (el && ACCIONES[el.dataset.action]) ACCIONES[el.dataset.action](el, e);
  });
  // Formularios con data-form (siempre evitamos recargar la página)
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.dataset.form && FORMULARIOS[f.dataset.form]) {
      e.preventDefault();
      FORMULARIOS[f.dataset.form](f, e);
    }
  });
  // Búsquedas y filtros en vivo
  document.addEventListener('input', e => {
    const k = e.target.dataset.live;
    if (k && BUSQUEDAS[k]) BUSQUEDAS[k](e.target);
  });
  // Cambios (archivos, selects de cliente)
  document.addEventListener('change', e => {
    const k = e.target.dataset.change;
    if (k && CAMBIOS[k]) CAMBIOS[k](e.target);
  });

  enrutar();
});

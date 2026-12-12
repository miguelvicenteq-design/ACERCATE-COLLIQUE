/* ============================================================
   pages-caja.js — Ventas (caja), Pagos, Boletas, Clientes,
   Proveedores, Cierre de caja, Reportes y Configuración
   ============================================================ */

/* ================= VENTAS (CAJA / POS) ================= */

/** Stock disponible de un producto = stock real − unidades que ya están en el carrito. */
function disponible(p) {
  const enCarrito = S.carrito.find(i => i.id === p.id);
  return p.stock - (enCarrito ? enCarrito.cant : 0);
}

/** Cuadrícula de productos con foto para tocar y agregar al carrito. */
function listaVenta() {
  const q = ($('#q-venta')?.value || '').trim().toLowerCase();
  const cat = $('#cat-venta')?.value || '';
  const prods = leer('productos', []).filter(p =>
    (!q || p.nombre.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q)) &&
    (!cat || p.categoria === cat));
  if (!prods.length) return '<div class="vacio">Sin resultados para la búsqueda</div>';
  return `<div class="grid-venta">${prods.map(p => {
    const disp = disponible(p);
    const enCarrito = S.carrito.find(i => i.id === p.id);
    return `
    <button class="card prod-venta ${disp <= 0 ? 'agotado' : ''}" data-action="agregarCarrito" data-id="${p.id}" ${disp <= 0 ? 'disabled' : ''}>
      <div class="thumb" data-img="prod-${p.id}">${emojiCat(p.categoria)}</div>
      <strong>${esc(p.nombre)}</strong>
      <span class="precio">${soles(p.venta)}</span>
      <small>${disp <= 0 ? 'Agotado' : 'Disponible: ' + disp}</small>
      ${enCarrito ? `<span class="badge-cant">${enCarrito.cant}</span>` : ''}
    </button>`;
  }).join('')}</div>`;
}

function totalCarrito() {
  return redondear(sumar(S.carrito.map(i => i.cant * i.precio)));
}

/** Carrito con cantidades, totales con IGV incluido y selección de cliente. */
function vistaCarrito() {
  if (!S.carrito.length) {
    return `<h2>🛒 Carrito</h2><div class="vacio">Toca un producto para agregarlo</div>`;
  }
  const total = totalCarrito();
  const igv = redondear(total - total / 1.18);   // IGV 18 % incluido en el precio
  const subtotal = redondear(total - igv);
  const unidades = sumar(S.carrito.map(i => i.cant));
  const clientes = leer('clientes', []);
  return `
    <h2>🛒 Carrito <span class="badge">${unidades}</span></h2>
    <ul class="lista-carrito">
      ${S.carrito.map((it, i) => `
      <li>
        <div><strong>${esc(it.nombre)}</strong><small>${soles(it.precio)} c/u</small></div>
        <span class="subtotal">${soles(it.cant * it.precio)}</span>
        <div class="qty">
          <button class="icon-btn" data-action="cambiarCant" data-i="${i}" data-d="-1">−</button>
          <b>${it.cant}</b>
          <button class="icon-btn" data-action="cambiarCant" data-i="${i}" data-d="1">+</button>
          <button class="icon-btn" data-action="quitarItem" data-i="${i}" title="Quitar">✕</button>
        </div>
      </li>`).join('')}
    </ul>
    <label>Cliente (opcional)
      <select data-change="clienteVenta">
        <option value="">Público general</option>
        ${clientes.map(c => `<option value="${c.id}" ${S.clienteVenta === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}
      </select>
    </label>
    <div class="totales">
      <div><span>Op. gravada (sin IGV)</span><span>${soles(subtotal)}</span></div>
      <div><span>IGV 18 % (incluido)</span><span>${soles(igv)}</span></div>
      <div class="total"><span>TOTAL</span><strong>${soles(total)}</strong></div>
    </div>
    <div class="form-actions">
      <button class="btn btn-ghost" data-action="vaciarCarrito">🧹 Vaciar</button>
      <button class="btn btn-verde" data-action="cobrar">💳 Cobrar</button>
    </div>`;
}

function redrawCarrito() { const c = $('#carrito'); if (c) c.innerHTML = vistaCarrito(); }
function redrawLista() { const l = $('#lista-venta'); if (l) { l.innerHTML = listaVenta(); cargarImagenesDeProductos(); } }

VISTAS.ventas = () => `
  <div class="pos">
    <section class="card">
      <div class="toolbar">
        <input id="q-venta" class="buscador" type="search" placeholder="🔍 Buscar producto..." data-live="buscarVenta">
        <select id="cat-venta" data-live="buscarVenta" style="max-width:240px">${opcionesCategorias('', true)}</select>
      </div>
      <div id="lista-venta">${listaVenta()}</div>
    </section>
    <aside class="card carrito-card" id="carrito">${vistaCarrito()}</aside>
  </div>`;

BUSQUEDAS.buscarVenta = () => redrawLista();

ACCIONES.agregarCarrito = el => {
  const p = leer('productos', []).find(x => x.id === el.dataset.id);
  if (!p) return;
  if (disponible(p) <= 0) return toast('No hay más stock disponible de este producto', 'error');
  const item = S.carrito.find(i => i.id === p.id);
  if (item) item.cant++;
  else S.carrito.push({ id: p.id, nombre: p.nombre, codigo: p.codigo, precio: p.venta, cant: 1 });
  redrawCarrito();
  redrawLista();
  // Animación de rebote del carrito
  const c = $('#carrito');
  c.classList.remove('rebote');
  void c.offsetWidth;   // reinicia la animación
  c.classList.add('rebote');
};

ACCIONES.cambiarCant = el => {
  const i = Number(el.dataset.i);
  const d = Number(el.dataset.d);
  const it = S.carrito[i];
  if (!it) return;
  const p = leer('productos', []).find(x => x.id === it.id);
  if (d > 0 && (!p || disponible(p) <= 0)) return toast('Stock insuficiente', 'error');
  it.cant += d;
  if (it.cant <= 0) S.carrito.splice(i, 1);
  redrawCarrito();
  redrawLista();
};

ACCIONES.quitarItem = el => {
  S.carrito.splice(Number(el.dataset.i), 1);
  redrawCarrito();
  redrawLista();
};

ACCIONES.vaciarCarrito = () => {
  S.carrito = [];
  S.clienteVenta = '';
  redrawCarrito();
  redrawLista();
};

CAMBIOS.clienteVenta = el => { S.clienteVenta = el.value; };

/** Revisa que haya stock suficiente para todo el carrito. Devuelve un error o ''. */
function validarStockCarrito() {
  if (!S.carrito.length) return 'El carrito está vacío';
  const prods = leer('productos', []);
  for (const it of S.carrito) {
    const p = prods.find(x => x.id === it.id);
    if (!p) return `"${it.nombre}" ya no existe en el catálogo`;
    if (it.cant > p.stock) return `Stock insuficiente de "${p.nombre}" (disponible: ${p.stock})`;
  }
  return '';
}

/* ================= PAGOS ================= */

/** Abre el modal de pago: método, cálculo del vuelto y confirmación. */
ACCIONES.cobrar = () => {
  const error = validarStockCarrito();
  if (error) return toast(error, 'error');
  const total = totalCarrito();

  // Los radios de método están DENTRO del formulario para que el envío los lea.
  abrirModal('💳 Pagos', `
    <div class="total-box"><span>Total a pagar</span><strong>${soles(total)}</strong></div>
    <p class="hint">Solo se registra el método de pago. No se realizan cobros reales ni se guardan datos de tarjeta.</p>
    <form data-form="cobrar" data-total="${total}" class="form-stack" novalidate>
      <div class="metodos">
        ${METODOS.map(m => `
          <label class="metodo">
            <input type="radio" name="metodo" value="${m.id}" ${m.id === 'efectivo' ? 'checked' : ''}>
            <span>${m.icono} ${m.nombre}</span>
          </label>`).join('')}
      </div>
      <div id="bloque-efectivo">
        <label>Monto recibido (S/)<input name="recibido" type="number" step="0.01" min="0"></label>
        <div class="vuelto" id="vuelto-txt">Vuelto: S/ 0.00</div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost" data-cerrar>Cancelar</button>
        <button class="btn btn-verde" type="submit">✅ Confirmar venta</button>
      </div>
    </form>`, ov => {
    const form = ov.querySelector('form');
    const bloque = ov.querySelector('#bloque-efectivo');
    const txt = ov.querySelector('#vuelto-txt');
    const actualizar = () => {
      const metodo = form.querySelector('input[name=metodo]:checked').value;
      bloque.classList.toggle('hidden', metodo !== 'efectivo');
      const r = Number(form.elements.recibido.value || 0);
      const diferencia = redondear(r - total);
      txt.textContent = metodo !== 'efectivo' ? ''
        : diferencia >= 0 ? 'Vuelto: ' + soles(diferencia) : 'Falta: ' + soles(-diferencia);
    };
    ov.querySelectorAll('input[name=metodo]').forEach(r => r.addEventListener('change', actualizar));
    form.elements.recibido.addEventListener('input', actualizar);
    actualizar();
  });
};

FORMULARIOS.cobrar = form => {
  const metodo = form.querySelector('input[name=metodo]:checked').value;
  const total = Number(form.dataset.total);
  let recibido = total, vuelto = 0;
  if (metodo === 'efectivo') {
    const r = form.elements.recibido.value;
    if (!positivo(r)) return toast('Ingresa el monto recibido (número igual o mayor que 0)', 'error');
    recibido = redondear(Number(r));
    if (recibido < total) return toast(`Faltan ${soles(total - recibido)} para completar el pago`, 'error');
    vuelto = redondear(recibido - total);
  }
  registrarVenta(metodo, recibido, vuelto);
};

/* ================= REGISTRO DE VENTA ================= */

/** Guarda la venta: descuenta stock, crea la boleta numerada y muestra la confetti. */
function registrarVenta(metodo, recibido, vuelto) {
  const error = validarStockCarrito();
  if (error) return toast(error, 'error');

  const productos = leer('productos', []);
  const movs = leer('movimientos', []);
  const ahora = new Date().toISOString();
  const corr = leer('correlativo', 0) + 1;
  const numero = 'B001-' + String(corr).padStart(6, '0');
  const total = totalCarrito();
  const igv = redondear(total - total / 1.18);
  const subtotal = redondear(total - igv);

  const clienteObj = S.clienteVenta ? leer('clientes', []).find(c => c.id === S.clienteVenta) : null;
  const cliente = clienteObj
    ? { nombre: clienteObj.nombre, documento: clienteObj.documento || '', telefono: clienteObj.telefono || '' }
    : null;

  const items = S.carrito.map(it => ({
    id: it.id, nombre: it.nombre, codigo: it.codigo, precio: it.precio, cant: it.cant,
    subtotal: redondear(it.precio * it.cant)
  }));

  // Descontar stock y registrar el movimiento de cada producto
  items.forEach(it => {
    const p = productos.find(x => x.id === it.id);
    p.stock -= it.cant;
    movs.push({
      id: uid(), fecha: ahora, productoId: p.id, nombre: p.nombre, tipo: 'venta',
      cant: -it.cant, saldo: p.stock, motivo: 'Venta ' + numero, usuario: S.usuario.nombre
    });
  });

  const venta = {
    id: uid(), numero, fecha: ahora, cajero: S.usuario.nombre, cliente, items,
    subtotal, igv, total, metodo, recibido, vuelto, estado: 'emitida'
  };
  const ventas = leer('ventas', []);
  ventas.push(venta);

  guardar('productos', productos);
  guardar('movimientos', movs);
  guardar('ventas', ventas);
  guardar('correlativo', corr);

  cerrarModal();
  S.carrito = [];
  S.clienteVenta = '';
  refrescar();
  confetti();
  toast('¡Venta registrada! ' + numero + ' ✔');
  verBoleta(venta.id);
}

/* ================= BOLETAS ================= */

/** Arma la nota de venta en formato ticket de 80 mm. */
function boletaHTML(v) {
  const c = leer('config', {});
  const anulada = v.estado === 'anulada';
  const clienteTxt = v.cliente
    ? esc(v.cliente.nombre) + (v.cliente.documento ? ' · ' + esc(v.cliente.documento) : '')
    : 'Público general';
  return `
  <div class="ticket ${anulada ? 'anulada' : ''}" id="ticket">
    <div class="t-centro">
      <img class="logo-img t-logo" src="${LOGO_URI}" alt="">
      <strong>${esc(c.nombre)}</strong><br>
      RUC ${esc(c.ruc)}<br>
      ${esc(c.direccion)}<br>
      Tel. ${esc(c.telefono)}
    </div>
    <div class="t-linea"></div>
    <div class="t-centro">
      <b>NOTA DE VENTA${anulada ? ' (ANULADA)' : ''}</b><br>
      <b>${v.numero}</b>
    </div>
    <div>
      Fecha: ${fmtFecha(v.fecha)}<br>
      Cajero: ${esc(v.cajero)}<br>
      Cliente: ${clienteTxt}
    </div>
    <div class="t-linea"></div>
    <table class="t-tabla">
      <thead><tr><th>Cant</th><th>Descripción</th><th class="der">Importe</th></tr></thead>
      <tbody>
        ${v.items.map(i => `
        <tr>
          <td>${i.cant}</td>
          <td>${esc(i.nombre)}<br><small>${soles(i.precio)} c/u</small></td>
          <td class="der">${soles(i.subtotal)}</td>
        </tr>`).join('')}
      </tbody>
    </table>
    <div class="t-linea"></div>
    <div class="t-fila"><span>Op. gravada (sin IGV)</span><span>${soles(v.subtotal)}</span></div>
    <div class="t-fila"><span>IGV 18 % (incluido)</span><span>${soles(v.igv)}</span></div>
    <div class="t-fila t-total"><span>TOTAL</span><span>${soles(v.total)}</span></div>
    <div class="t-fila"><span>Pago (${nombreMetodo(v.metodo)})</span><span>${soles(v.recibido)}</span></div>
    ${v.metodo === 'efectivo' ? `<div class="t-fila"><span>Vuelto</span><span>${soles(v.vuelto)}</span></div>` : ''}
    <div class="t-linea"></div>
    <p class="t-centro t-aviso">Documento interno, no válido como comprobante de pago</p>
    <p class="t-centro">¡Gracias por tu compra!<br>${esc(c.eslogan)}</p>
  </div>`;
}

/** Abre la boleta en un modal con acciones de imprimir, PDF, WhatsApp y anular. */
function verBoleta(id) {
  const v = leer('ventas', []).find(x => x.id === id);
  if (!v) return toast('No se encontró la boleta', 'error');
  abrirModal('🧾 Boleta ' + v.numero, `
    <div class="ticket-wrap">${boletaHTML(v)}</div>
    <div class="form-actions">
      <button class="btn btn-azul" data-action="imprimirBoleta">🖨️ Imprimir (80 mm)</button>
      <button class="btn btn-naranja" data-action="imprimirBoleta">📄 Guardar como PDF</button>
      <button class="btn btn-verde" data-action="whatsappBoleta" data-id="${v.id}">💬 Enviar por WhatsApp</button>
      ${v.estado === 'emitida' ? `<button class="btn btn-danger" data-action="anularVenta" data-id="${v.id}">⛔ Anular</button>` : ''}
      <button class="btn btn-ghost" data-cerrar>Cerrar</button>
    </div>
    <p class="hint">Para guardar como PDF, elige "Guardar como PDF" como destino en el diálogo de impresión.</p>`);
  aplicarLogo();
}

ACCIONES.verBoleta = el => verBoleta(el.dataset.id);
ACCIONES.imprimirBoleta = () => window.print();

/** Envía un resumen de la boleta por WhatsApp (al número del cliente si existe). */
ACCIONES.whatsappBoleta = el => {
  const v = leer('ventas', []).find(x => x.id === el.dataset.id);
  if (!v) return;
  const c = leer('config', {});
  const texto =
`*${c.nombre}*
Nota de venta ${v.numero}
Fecha: ${fmtFecha(v.fecha)}
${v.items.map(i => `• ${i.cant} x ${i.nombre} = ${soles(i.subtotal)}`).join('\n')}
*TOTAL: ${soles(v.total)}*
Pago: ${nombreMetodo(v.metodo)}
_Documento interno, no válido como comprobante de pago_`;
  const tel = (v.cliente?.telefono || '').replace(/\D/g, '');
  const base = tel ? `https://wa.me/51${tel}` : 'https://wa.me/';
  window.open(base + '?text=' + encodeURIComponent(texto), '_blank');
};

/** Anula una nota de venta y devuelve el stock al inventario. */
ACCIONES.anularVenta = async el => {
  const ventas = leer('ventas', []);
  const v = ventas.find(x => x.id === el.dataset.id);
  if (!v || v.estado === 'anulada') return;
  if (!(await confirmar(`¿Anular la nota ${v.numero}? El stock de los productos será devuelto al inventario.`))) return;

  const productos = leer('productos', []);
  const movs = leer('movimientos', []);
  v.items.forEach(it => {
    const p = productos.find(x => x.id === it.id);
    if (!p) return;
    p.stock += it.cant;
    movs.push({
      id: uid(), fecha: new Date().toISOString(), productoId: p.id, nombre: p.nombre,
      tipo: 'anulacion', cant: it.cant, saldo: p.stock, motivo: 'Anulación ' + v.numero,
      usuario: S.usuario.nombre
    });
  });
  v.estado = 'anulada';
  v.anulada = new Date().toISOString();
  guardar('productos', productos);
  guardar('movimientos', movs);
  guardar('ventas', ventas);
  cerrarModal();
  toast('Nota anulada, stock devuelto ↩️');
  refrescar();
};

/** Tabla de boletas con búsqueda por número, cliente o cajero. */
function tablaBoletas() {
  const q = ($('#q-bol')?.value || '').trim().toLowerCase();
  const lista = leer('ventas', []).slice().reverse().filter(v =>
    !q || v.numero.toLowerCase().includes(q) ||
    (v.cliente?.nombre || '').toLowerCase().includes(q) || v.cajero.toLowerCase().includes(q));
  if (!lista.length) return '<div class="vacio">No se encontraron boletas</div>';
  return `
  <div class="card table-wrap"><table class="tabla">
    <thead><tr><th>Número</th><th>Fecha</th><th>Cliente</th><th>Cajero</th><th>Pago</th><th class="der">Total</th><th>Estado</th><th></th></tr></thead>
    <tbody>${lista.map(v => `
      <tr>
        <td><b>${v.numero}</b></td>
        <td>${fmtFecha(v.fecha)}</td>
        <td>${esc(v.cliente?.nombre || 'Público general')}</td>
        <td>${esc(v.cajero)}</td>
        <td>${nombreMetodo(v.metodo)}</td>
        <td class="der"><b>${soles(v.total)}</b></td>
        <td><span class="badge ${v.estado === 'anulada' ? 'badge-rojo' : 'badge-verde'}">${v.estado === 'anulada' ? 'Anulada' : 'Emitida'}</span></td>
        <td><button class="icon-btn" data-action="verBoleta" data-id="${v.id}" title="Ver boleta">👁️</button></td>
      </tr>`).join('')}
    </tbody>
  </table></div>`;
}

VISTAS.boletas = () => `
  <div class="toolbar">
    <input id="q-bol" class="buscador" type="search" placeholder="🔍 Buscar por número, cliente o cajero..." data-live="buscarBoletas">
  </div>
  <div id="tabla-boletas">${tablaBoletas()}</div>`;

BUSQUEDAS.buscarBoletas = () => { $('#tabla-boletas').innerHTML = tablaBoletas(); };

/* ================= PAGOS (resumen del día, solo administrador) ================= */

VISTAS.pagos = () => {
  const hoyK = diaLocal(new Date());
  const ventas = leer('ventas', []).filter(v => v.estado !== 'anulada' && diaDe(v.fecha) === hoyK);
  const porMetodo = METODOS.map(m => {
    const lista = ventas.filter(v => v.metodo === m.id);
    return { ...m, total: sumar(lista.map(v => v.total)), n: lista.length };
  });
  return `
    <div class="grid-4">
      ${porMetodo.map((m, i) => `
        <div class="card stat lift c-${['rojo', 'azul', 'verde', 'naranja'][i]}">
          <span class="stat-ico">${m.icono}</span>
          <small>${m.nombre} hoy</small>
          <strong data-count="${m.total}" data-money>S/ 0.00</strong>
          <small>${m.n} operación(es)</small>
        </div>`).join('')}
    </div>
    <section class="card">
      <h2>💳 Pagos registrados hoy</h2>
      ${ventas.length ? `
      <div class="table-wrap"><table class="tabla">
        <thead><tr><th>Nota</th><th>Hora</th><th>Método</th><th class="der">Recibido</th><th class="der">Vuelto</th><th class="der">Total</th></tr></thead>
        <tbody>${ventas.slice().reverse().map(v => `<tr>
          <td>${v.numero}</td>
          <td>${new Date(v.fecha).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</td>
          <td>${nombreMetodo(v.metodo)}</td>
          <td class="der">${soles(v.recibido)}</td>
          <td class="der">${soles(v.vuelto)}</td>
          <td class="der"><b>${soles(v.total)}</b></td>
        </tr>`).join('')}</tbody>
      </table></div>` : '<div class="vacio">Aún no hay pagos hoy</div>'}
    </section>`;
};

/* ================= CLIENTES Y PROVEEDORES ================= */

/** Vista común para clientes y proveedores ('clientes' | 'proveedores'). */
function vistaContactos(tipo) {
  const etiqueta = tipo === 'clientes' ? 'cliente' : 'proveedor';
  return `
    <div class="toolbar">
      <input id="q-${tipo}" class="buscador" type="search" placeholder="🔍 Buscar por nombre o documento..." data-live="buscarContactos" data-tipo="${tipo}">
      <button class="btn btn-primary" data-action="nuevoContacto" data-tipo="${tipo}">➕ Nuevo ${etiqueta}</button>
    </div>
    <div id="tabla-${tipo}">${tablaContactos(tipo)}</div>`;
}

function tablaContactos(tipo) {
  const q = ($('#q-' + tipo)?.value || '').trim().toLowerCase();
  const lista = leer(tipo, []).filter(c =>
    !q || c.nombre.toLowerCase().includes(q) || (c.documento || '').includes(q));
  if (!lista.length) return '<div class="vacio">No hay registros todavía</div>';
  return `
  <div class="card table-wrap"><table class="tabla">
    <thead><tr><th>Nombre / razón social</th><th>DNI / RUC</th><th>Teléfono</th><th>Correo</th><th></th></tr></thead>
    <tbody>${lista.map(c => `
      <tr>
        <td><b>${esc(c.nombre)}</b></td>
        <td>${esc(c.documento || '—')}</td>
        <td>${esc(c.telefono || '—')}</td>
        <td>${esc(c.correo || '—')}</td>
        <td class="der">
          <button class="icon-btn" data-action="editarContacto" data-tipo="${tipo}" data-id="${c.id}" title="Editar">✏️</button>
          <button class="icon-btn" data-action="eliminarContacto" data-tipo="${tipo}" data-id="${c.id}" title="Eliminar">🗑️</button>
        </td>
      </tr>`).join('')}
    </tbody>
  </table></div>`;
}

VISTAS.clientes = () => vistaContactos('clientes');
VISTAS.proveedores = () => vistaContactos('proveedores');
BUSQUEDAS.buscarContactos = el => { $('#tabla-' + el.dataset.tipo).innerHTML = tablaContactos(el.dataset.tipo); };

function formContacto(tipo, c = {}) {
  return `
  <form data-form="contacto" data-tipo="${tipo}" data-id="${c.id || ''}" class="form-grid" novalidate>
    <label class="full">Nombre o razón social<input name="nombre" value="${esc(c.nombre || '')}" required maxlength="80"></label>
    <label>DNI / RUC<input name="documento" inputmode="numeric" value="${esc(c.documento || '')}" placeholder="8 u 11 dígitos"></label>
    <label>Teléfono<input name="telefono" inputmode="tel" value="${esc(c.telefono || '')}" placeholder="Solo números"></label>
    <label class="full">Correo<input name="correo" type="email" value="${esc(c.correo || '')}"></label>
    <div class="form-actions full">
      <button type="button" class="btn btn-ghost" data-cerrar>Cancelar</button>
      <button class="btn btn-primary" type="submit">💾 Guardar</button>
    </div>
  </form>`;
}

ACCIONES.nuevoContacto = el => {
  const tipo = el.dataset.tipo;
  abrirModal(tipo === 'clientes' ? '➕ Nuevo cliente' : '➕ Nuevo proveedor', formContacto(tipo));
};

ACCIONES.editarContacto = el => {
  const tipo = el.dataset.tipo;
  const c = leer(tipo, []).find(x => x.id === el.dataset.id);
  if (!c) return;
  abrirModal('✏️ Editar registro', formContacto(tipo, c));
};

FORMULARIOS.contacto = form => {
  const f = form.elements;
  const tipo = form.dataset.tipo, id = form.dataset.id;
  const d = {
    nombre: f.nombre.value.trim(), documento: f.documento.value.trim(),
    telefono: f.telefono.value.trim(), correo: f.correo.value.trim()
  };
  if (!d.nombre) return toast('El nombre es obligatorio', 'error');
  if (d.documento && !/^\d{8}$|^\d{11}$/.test(d.documento)) return toast('El DNI debe tener 8 dígitos y el RUC 11', 'error');
  if (d.telefono && !/^\d{6,9}$/.test(d.telefono)) return toast('El teléfono debe tener solo números (6 a 9 dígitos)', 'error');
  if (d.correo && !/^\S+@\S+\.\S+$/.test(d.correo)) return toast('El correo no es válido', 'error');

  const lista = leer(tipo, []);
  if (id) Object.assign(lista.find(x => x.id === id), d);
  else lista.push({ id: uid(), ...d, creado: new Date().toISOString() });
  guardar(tipo, lista);
  cerrarModal();
  toast('Registro guardado ✔');
  refrescar();
};

ACCIONES.eliminarContacto = async el => {
  const tipo = el.dataset.tipo, id = el.dataset.id;
  const c = leer(tipo, []).find(x => x.id === id);
  if (!c) return;
  if (!(await confirmar(`¿Eliminar a "${c.nombre}"?`))) return;
  guardar(tipo, leer(tipo, []).filter(x => x.id !== id));
  toast('Registro eliminado 🗑️');
  refrescar();
};

/* ================= CIERRE DE CAJA ================= */

VISTAS.cierre = () => {
  const caja = leer('caja', null);
  const hist = leer('cierres', []).slice().reverse().slice(0, 10);

  if (!caja) {
    return `
      <section class="card" style="max-width:520px">
        <h2>🔓 Abrir caja</h2>
        <p class="hint">Registra el dinero en efectivo con el que inicias el turno.</p>
        <form data-form="abrirCaja" class="form-stack" novalidate>
          <label>Monto inicial en caja (S/)<input name="inicial" type="number" step="0.01" min="0" required></label>
          <button class="btn btn-verde" type="submit">Abrir caja</button>
        </form>
      </section>
      ${historialCierres(hist)}`;
  }

  const ventas = leer('ventas', []).filter(v => v.estado !== 'anulada' && v.fecha >= caja.apertura);
  const porMetodo = METODOS.map(m => ({ ...m, total: redondear(sumar(ventas.filter(v => v.metodo === m.id).map(v => v.total))) }));
  const efectivoVentas = porMetodo.find(m => m.id === 'efectivo').total;
  const totalVentas = redondear(sumar(ventas.map(v => v.total)));
  const esperado = redondear(caja.inicial + efectivoVentas);

  return `
    <section class="card">
      <h2>🔐 Caja abierta desde ${fmtFecha(caja.apertura)}</h2>
      <p>Turno de <b>${esc(caja.cajero)}</b> · Monto inicial: <b>${soles(caja.inicial)}</b> · Notas: <b>${ventas.length}</b></p>
      <div class="grid-4">
        ${porMetodo.map(m => `<div class="card stat lift"><span class="stat-ico">${m.icono}</span><small>${m.nombre}</small><strong>${soles(m.total)}</strong></div>`).join('')}
      </div>
      <div class="totales">
        <div><span>Total de ventas del turno</span><strong>${soles(totalVentas)}</strong></div>
        <div><span>Efectivo esperado en caja (inicial + efectivo)</span><strong>${soles(esperado)}</strong></div>
      </div>
      <form data-form="cerrarCaja" data-esperado="${esperado}" class="form-stack" novalidate>
        <label>Efectivo contado en caja (S/)<input name="contado" type="number" step="0.01" min="0" data-live="difCaja" required></label>
        <div class="dif" id="dif">Diferencia: S/ 0.00</div>
        <label>Observaciones<input name="obs" maxlength="120" placeholder="Opcional"></label>
        <button class="btn btn-danger" type="submit">🔒 Cerrar caja</button>
      </form>
    </section>
    ${historialCierres(hist)}`;
};

/** Diferencia en vivo mientras se escribe el efectivo contado. */
BUSQUEDAS.difCaja = el => {
  const esperado = Number(el.form.dataset.esperado);
  const dif = redondear(Number(el.value || 0) - esperado);
  const out = $('#dif');
  out.textContent = 'Diferencia: ' + soles(dif) + (dif === 0 ? ' ✅ Cuadra' : dif > 0 ? ' (sobra)' : ' (falta)');
  out.className = 'dif' + (dif < 0 ? ' neg' : '');
};

FORMULARIOS.abrirCaja = form => {
  const v = form.elements.inicial.value;
  if (!positivo(v)) return toast('El monto inicial debe ser 0 o mayor', 'error');
  guardar('caja', {
    id: uid(), apertura: new Date().toISOString(),
    inicial: redondear(Number(v)), cajero: S.usuario.nombre
  });
  toast('Caja abierta 🔓');
  refrescar();
};

FORMULARIOS.cerrarCaja = async form => {
  const caja = leer('caja', null);
  if (!caja) return toast('No hay una caja abierta', 'error');
  const v = form.elements.contado.value;
  if (!positivo(v)) return toast('Ingresa el efectivo contado (0 o mayor)', 'error');

  const contado = redondear(Number(v));
  const esperado = Number(form.dataset.esperado);
  const diferencia = redondear(contado - esperado);
  const obs = form.elements.obs.value.trim();
  if (!(await confirmar(`¿Cerrar la caja? Diferencia: ${soles(diferencia)}`))) return;

  const ventas = leer('ventas', []).filter(x => x.estado !== 'anulada' && x.fecha >= caja.apertura);
  const porMetodo = Object.fromEntries(METODOS.map(m =>
    [m.id, redondear(sumar(ventas.filter(x => x.metodo === m.id).map(x => x.total)))]));

  const cierres = leer('cierres', []);
  cierres.push({
    id: uid(), apertura: caja.apertura, cierre: new Date().toISOString(), cajero: S.usuario.nombre,
    inicial: caja.inicial, notas: ventas.length, total: redondear(sumar(ventas.map(x => x.total))),
    porMetodo, esperado, contado, diferencia, obs
  });
  guardar('cierres', cierres);
  guardar('caja', null);
  toast('Caja cerrada 🔒');
  refrescar();
};

function historialCierres(hist) {
  if (!hist.length) return '';
  return `
    <section class="card">
      <h2>🗂️ Cierres anteriores</h2>
      <div class="table-wrap"><table class="tabla">
        <thead><tr><th>Cierre</th><th>Cajero</th><th class="der">Inicial</th><th class="der">Ventas</th><th class="der">Esperado</th><th class="der">Contado</th><th class="der">Diferencia</th></tr></thead>
        <tbody>${hist.map(c => `<tr>
          <td>${fmtFecha(c.cierre)}</td>
          <td>${esc(c.cajero)}</td>
          <td class="der">${soles(c.inicial)}</td>
          <td class="der">${soles(c.total)}</td>
          <td class="der">${soles(c.esperado)}</td>
          <td class="der">${soles(c.contado)}</td>
          <td class="der"><span class="badge ${c.diferencia === 0 ? 'badge-verde' : c.diferencia > 0 ? 'badge-amarillo' : 'badge-rojo'}">${soles(c.diferencia)}</span></td>
        </tr>`).join('')}</tbody>
      </table></div>
    </section>`;
}

/* ================= REPORTES (solo administrador) ================= */

/** Rango de fechas elegido en el reporte (AAAA-MM-DD). */
function rangoReporte() {
  return { desde: $('#rep-desde')?.value || '', hasta: $('#rep-hasta')?.value || '' };
}

/** Ventas (incluidas anuladas) dentro del rango de fechas. */
function ventasFiltradas() {
  const { desde, hasta } = rangoReporte();
  return leer('ventas', []).filter(v => {
    const k = diaDe(v.fecha);
    return (!desde || k >= desde) && (!hasta || k <= hasta);
  });
}

VISTAS.reportes = () => {
  const hoy = diaLocal(new Date());
  const inicioMes = hoy.slice(0, 8) + '01';
  return `
    <section class="card">
      <div class="toolbar">
        <label style="flex:1;min-width:160px">Desde<input type="date" id="rep-desde" value="${inicioMes}" data-live="reporte"></label>
        <label style="flex:1;min-width:160px">Hasta<input type="date" id="rep-hasta" value="${hoy}" data-live="reporte"></label>
        <button class="btn btn-verde" data-action="exportarCSV">⬇️ Exportar CSV</button>
      </div>
      <div id="resultado-reporte">${resultadoReporte()}</div>
    </section>`;
};

BUSQUEDAS.reporte = () => { $('#resultado-reporte').innerHTML = resultadoReporte(); animarContadores(); };

function resultadoReporte() {
  const { desde, hasta } = rangoReporte();
  if (desde && hasta && desde > hasta) {
    return '<div class="vacio">La fecha "desde" no puede ser posterior a la fecha "hasta"</div>';
  }
  const todas = ventasFiltradas();
  const vigentes = todas.filter(v => v.estado !== 'anulada');
  const total = redondear(sumar(vigentes.map(v => v.total)));
  const anuladas = todas.length - vigentes.length;
  const porMetodo = METODOS.map(m => ({
    ...m, total: redondear(sumar(vigentes.filter(v => v.metodo === m.id).map(v => v.total)))
  }));
  return `
    <div class="grid-4">
      <div class="card stat c-rojo"><small>Ventas totales</small><strong data-count="${total}" data-money>S/ 0.00</strong></div>
      <div class="card stat c-azul"><small>Notas emitidas</small><strong>${vigentes.length}</strong></div>
      <div class="card stat c-verde"><small>Ticket promedio</small><strong>${soles(vigentes.length ? total / vigentes.length : 0)}</strong></div>
      <div class="card stat c-naranja"><small>Notas anuladas</small><strong>${anuladas}</strong></div>
    </div>
    <div class="grid-2">
      <section class="card">
        <h2>Por método de pago</h2>
        <ul class="top-list">${porMetodo.map(m => `<li><span>${m.icono} ${m.nombre}</span><b>${soles(m.total)}</b></li>`).join('')}</ul>
      </section>
      <section class="card">
        <h2>Detalle de notas</h2>
        ${todas.length ? `<div class="table-wrap"><table class="tabla">
          <thead><tr><th>Número</th><th>Fecha</th><th>Pago</th><th class="der">Total</th><th>Estado</th></tr></thead>
          <tbody>${todas.slice().reverse().map(v => `<tr>
            <td>${v.numero}</td><td>${fmtFecha(v.fecha)}</td><td>${nombreMetodo(v.metodo)}</td>
            <td class="der">${soles(v.total)}</td>
            <td><span class="badge ${v.estado === 'anulada' ? 'badge-rojo' : 'badge-verde'}">${v.estado === 'anulada' ? 'Anulada' : 'Emitida'}</span></td>
          </tr>`).join('')}</tbody></table></div>`
          : '<div class="vacio">No hay ventas en este rango de fechas</div>'}
      </section>
    </div>`;
}

/** Exporta el reporte a CSV (separado por ";" para Excel en español). */
ACCIONES.exportarCSV = () => {
  const { desde, hasta } = rangoReporte();
  if (desde && hasta && desde > hasta) return toast('Revisa el rango de fechas', 'error');
  const lista = ventasFiltradas();
  if (!lista.length) return toast('No hay ventas para exportar en ese rango', 'error');
  const cab = ['Numero', 'Fecha', 'Cajero', 'Cliente', 'Documento', 'Metodo', 'Subtotal', 'IGV', 'Total', 'Recibido', 'Vuelto', 'Estado'];
  const filas = lista.map(v => [
    v.numero, fmtFecha(v.fecha), v.cajero, v.cliente?.nombre || 'Publico general', v.cliente?.documento || '',
    nombreMetodo(v.metodo), v.subtotal, v.igv, v.total, v.recibido, v.vuelto, v.estado
  ]);
  const csv = [cab, ...filas]
    .map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';'))
    .join('\r\n');
  descargar(
    new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
    `reporte_ventas_${desde || 'inicio'}_${hasta || 'fin'}.csv`
  );
  toast('CSV descargado ⬇️');
};

/* ================= CONFIGURACIÓN (solo administrador) ================= */

VISTAS.configuracion = () => {
  const c = leer('config', {});
  return `
    <div class="grid-2">
      <section class="card">
        <h2>🏪 Datos del negocio</h2>
        <form data-form="config" class="form-stack" novalidate>
          <label>Nombre comercial<input name="nombre" value="${esc(c.nombre)}" required maxlength="60"></label>
          <label>Lema<input name="eslogan" value="${esc(c.eslogan)}" maxlength="80"></label>
          <label>RUC<input name="ruc" inputmode="numeric" value="${esc(c.ruc)}" placeholder="11 dígitos"></label>
          <label>Dirección<input name="direccion" value="${esc(c.direccion)}" maxlength="120"></label>
          <label>Teléfono<input name="telefono" inputmode="tel" value="${esc(c.telefono)}"></label>
          <button class="btn btn-primary" type="submit">💾 Guardar configuración</button>
        </form>
      </section>
      <section class="card">
        <h2>🎨 Logo</h2>
        <div class="logo-prev"><img data-logo src="${LOGO_URI}" alt="Logo actual"></div>
        <div class="form-stack" style="margin-top:12px">
          <label class="btn btn-amarillo">📷 Cambiar logo
            <input type="file" accept="image/*" hidden data-change="logoPreview">
          </label>
          <small>Elige la imagen y luego pulsa "Guardar configuración". Se muestra sin deformarse.</small>
          <button class="btn btn-ghost" data-action="restaurarLogo">↩️ Usar logo original</button>
        </div>
        <h2 style="margin-top:22px">💾 Copia de seguridad</h2>
        <p class="hint">Exporta todos los datos (productos, ventas, clientes, imágenes) en un archivo JSON.</p>
        <div class="form-stack">
          <button class="btn btn-verde" data-action="exportarBackup">⬇️ Exportar datos</button>
          <label class="btn btn-azul">⬆️ Importar datos
            <input type="file" accept="application/json,.json" hidden data-change="importarBackup">
          </label>
        </div>
      </section>
    </div>`;
};

FORMULARIOS.config = async form => {
  const f = form.elements;
  const d = {
    nombre: f.nombre.value.trim(), eslogan: f.eslogan.value.trim(), ruc: f.ruc.value.trim(),
    direccion: f.direccion.value.trim(), telefono: f.telefono.value.trim()
  };
  if (!d.nombre) return toast('El nombre comercial es obligatorio', 'error');
  if (d.ruc && !/^\d{11}$/.test(d.ruc)) return toast('El RUC debe tener 11 dígitos', 'error');
  if (d.telefono && !/^[\d\s]{6,15}$/.test(d.telefono)) return toast('El teléfono no es válido', 'error');

  guardar('config', { ...leer('config', {}), ...d });
  if (S.logoPendiente) {
    await DB.guardarImagen('logo', S.logoPendiente);
    S.logoPendiente = null;
  }
  renderLayout();   // actualiza nombre y logo en el encabezado
  toast('Configuración guardada ✔');
};

CAMBIOS.logoPreview = input => {
  const f = input.files[0];
  if (!f) return;
  if (!f.type.startsWith('image/')) return toast('Selecciona una imagen', 'error');
  S.logoPendiente = f;
  const img = $('img[data-logo]');
  if (img) img.src = URL.createObjectURL(f);
  toast('Logo listo: pulsa "Guardar configuración" 💾');
};

ACCIONES.restaurarLogo = async () => {
  if (!(await confirmar('¿Volver al logo original (assets/logo.png)?'))) return;
  await DB.borrarImagen('logo');
  S.logoPendiente = null;
  renderLayout();
  toast('Logo original restaurado');
};

/** Exporta todo lo guardado (localStorage + imágenes) a un archivo JSON. */
ACCIONES.exportarBackup = async () => {
  const datos = {};
  Object.keys(localStorage)
    .filter(k => k.startsWith(DB.PREFIJO))
    .forEach(k => { datos[k] = localStorage.getItem(k); });
  const imagenes = {};
  for (const { k, v } of await DB.listarImagenes()) imagenes[k] = await blobABase64(v);
  const respaldo = {
    app: 'acercate-collique', version: 1,
    fecha: new Date().toISOString(), datos, imagenes
  };
  descargar(
    new Blob([JSON.stringify(respaldo)], { type: 'application/json' }),
    `respaldo_acercate_collique_${diaLocal(new Date())}.json`
  );
  toast('Copia de seguridad descargada 💾');
};

/** Importa una copia de seguridad, reemplazando los datos actuales. */
CAMBIOS.importarBackup = async input => {
  const f = input.files[0];
  if (!f) return;
  let respaldo;
  try {
    respaldo = JSON.parse(await f.text());
  } catch (e) {
    return toast('El archivo no es válido', 'error');
  }
  if (respaldo.app !== 'acercate-collique' || !respaldo.datos) {
    return toast('Este archivo no es una copia de Acércate Collique', 'error');
  }
  if (!(await confirmar('Esto reemplazará TODOS los datos actuales. ¿Continuar?'))) return;

  Object.keys(localStorage).filter(k => k.startsWith(DB.PREFIJO)).forEach(k => localStorage.removeItem(k));
  Object.entries(respaldo.datos).forEach(([k, v]) => localStorage.setItem(k, v));
  await DB.vaciarImagenes();
  for (const [k, dataUrl] of Object.entries(respaldo.imagenes || {})) {
    const blob = await (await fetch(dataUrl)).blob();
    await DB.guardarImagen(k, blob);
  }
  toast('Datos importados ✔ Recargando...');
  setTimeout(() => location.reload(), 900);
};

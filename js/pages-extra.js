/* ============================================================
   pages-extra.js — Mejoras añadidas
   - Dashboard ampliado (KPIs, meta mensual editable, gráficos,
     últimas ventas, productos sin movimiento, accesos rápidos)
   - Editar categorías (renombrar, y actualiza sus productos)
   - Ajuste de stock con conteo físico y motivo
   - Agregar producto desde la caja (Ventas)
   Este archivo se carga después de los demás y sustituye
   las vistas/funciones indicadas en cada sección.
   ============================================================ */

/* ---------- Acción auxiliar: ir a una sección ---------- */
ACCIONES.irA = el => { location.hash = '#/' + el.dataset.ruta; };

/** Ganancia estimada de un ítem: (precio de venta − precio de compra) × cantidad. */
function gananciaItem(it) {
  const p = leer('productos', []).find(x => x.id === it.id);
  return (it.precio - (p ? p.compra : 0)) * it.cant;
}

/* ================= DASHBOARD AMPLIADO ================= */

VISTAS.dashboard = () => {
  const todas = leer('ventas', []);
  const ventas = todas.filter(v => v.estado !== 'anulada');
  const prods = leer('productos', []);
  const meta = leer('meta', 5000);

  const hoyK = diaLocal(new Date());
  const mesK = hoyK.slice(0, 7);
  const deHoy = ventas.filter(v => diaDe(v.fecha) === hoyK);
  const delMes = ventas.filter(v => diaDe(v.fecha).startsWith(mesK));

  const totalHoy = redondear(sumar(deHoy.map(v => v.total)));
  const totalMes = redondear(sumar(delMes.map(v => v.total)));
  const gananciaHoy = redondear(sumar(deHoy.flatMap(v => v.items).map(gananciaItem)));
  const ticket = delMes.length ? redondear(totalMes / delMes.length) : 0;
  const valorInv = redondear(sumar(prods.map(p => p.stock * p.compra)));
  const bajos = prods.filter(p => p.stock <= p.minimo);
  const agotados = prods.filter(p => p.stock <= 0).length;
  const pctMeta = meta > 0 ? Math.min(totalMes / meta * 100, 100) : 0;

  // Ventas de los últimos 7 días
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
  const maxDia = Math.max(...dias.map(d => d.total), 1);

  // Distribución por método de pago (del mes)
  const porMetodo = METODOS.map(m => ({
    ...m, total: redondear(sumar(delMes.filter(v => v.metodo === m.id).map(v => v.total)))
  }));
  const maxMetodo = Math.max(...porMetodo.map(m => m.total), 1);

  // Productos más vendidos del mes (por unidades)
  const conteo = {};
  delMes.forEach(v => v.items.forEach(it => { conteo[it.nombre] = (conteo[it.nombre] || 0) + it.cant; }));
  const top = Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Productos sin ventas en los últimos 30 días
  const limite = Date.now() - 30 * 864e5;
  const vendidosIds = new Set(ventas
    .filter(v => new Date(v.fecha).getTime() >= limite)
    .flatMap(v => v.items.map(i => i.id)));
  const sinMov = prods.filter(p => p.stock > 0 && !vendidosIds.has(p.id)).slice(0, 5);

  const ultimas = todas.slice().reverse().slice(0, 5);

  return `
    <div class="acciones-rapidas">
      <button class="btn btn-verde" data-action="irA" data-ruta="ventas">🧾 Nueva venta</button>
      <button class="btn btn-azul" data-action="nuevoProducto">➕ Nuevo producto</button>
      <button class="btn btn-naranja" data-action="irA" data-ruta="inventario">📦 Inventario</button>
      <button class="btn btn-amarillo" data-action="irA" data-ruta="reportes">📈 Reportes</button>
      <button class="btn btn-ghost" data-action="irA" data-ruta="cierre">🔐 Cierre de caja</button>
    </div>

    <div class="grid-4">
      <div class="card stat c-rojo lift"><span class="stat-ico">💰</span><small>Ventas de hoy</small><strong data-count="${totalHoy}" data-money>S/ 0.00</strong><small class="kpi-extra">${deHoy.length} nota(s)</small></div>
      <div class="card stat c-azul lift"><span class="stat-ico">📅</span><small>Ventas del mes</small><strong data-count="${totalMes}" data-money>S/ 0.00</strong><small class="kpi-extra">${delMes.length} nota(s)</small></div>
      <div class="card stat c-verde lift"><span class="stat-ico">📈</span><small>Ganancia estimada hoy</small><strong data-count="${gananciaHoy}" data-money>S/ 0.00</strong><small class="kpi-extra">Venta − costo de compra</small></div>
      <div class="card stat c-naranja lift"><span class="stat-ico">🎫</span><small>Ticket promedio del mes</small><strong>${soles(ticket)}</strong><small class="kpi-extra">Valor del inventario: ${soles(valorInv)}</small></div>
    </div>

    <div class="grid-2">
      <section class="card">
        <h2>📊 Ventas de los últimos 7 días</h2>
        <div class="grafico">
          ${dias.map((d, i) => `
            <div class="barra-col">
              <span class="barra-val">${d.total ? soles(d.total) : ''}</span>
              <div class="barra b${i % 5}" style="height:${Math.max(d.total / maxDia * 170, 4)}px"></div>
              <small>${d.etiqueta}</small>
            </div>`).join('')}
        </div>
      </section>
      <section class="card">
        <div class="toolbar" style="margin-bottom:6px">
          <h2 style="margin:0;flex:1">🎯 Meta del mes</h2>
          <button class="icon-btn" data-action="editarMeta" title="Editar meta">✏️</button>
        </div>
        <p class="hint">Vendido: <b>${soles(totalMes)}</b> de <b>${soles(meta)}</b></p>
        <div class="meta-barra"><div style="width:${pctMeta.toFixed(1)}%"></div></div>
        <p><b>${pctMeta.toFixed(1)} %</b> ${pctMeta >= 100 ? '🎉 ¡Meta cumplida!' : 'de la meta alcanzada'}</p>
        <h2 style="margin-top:14px">💳 Ventas por método (mes)</h2>
        <div class="barra-h">
          ${porMetodo.map((m, i) => `
            <div class="barra-h-fila">
              <span>${m.icono} ${m.nombre}</span>
              <div class="barra-h-track"><div class="b${i}" style="width:${(m.total / maxMetodo * 100).toFixed(1)}%"></div></div>
              <b>${soles(m.total)}</b>
            </div>`).join('')}
        </div>
      </section>
    </div>

    <div class="grid-2">
      <section class="card">
        <h2>🏆 Productos más vendidos (mes)</h2>
        ${top.length
          ? `<ol class="top-list medallas">${top.map(([n, c]) => `<li><span>${esc(n)}</span><b>${c} u.</b></li>`).join('')}</ol>`
          : '<div class="vacio">Aún no hay ventas este mes</div>'}
      </section>
      <section class="card">
        <h2>🚨 Alertas de poco stock</h2>
        ${bajos.length
          ? `<ul class="top-list">${bajos.map(p => `<li><span>⚠️ ${esc(p.nombre)}</span><b class="stock-bajo">${p.stock} / mín. ${p.minimo}</b></li>`).join('')}</ul>`
          : '<div class="vacio">✅ Todo el stock está en orden</div>'}
        <p class="hint">Agotados: <b>${agotados}</b> · Productos con alerta: <b>${bajos.length}</b></p>
      </section>
    </div>

    <div class="grid-2">
      <section class="card">
        <h2>🧾 Últimas ventas</h2>
        ${ultimas.length ? `<div class="table-wrap"><table class="tabla">
          <thead><tr><th>Nota</th><th>Hora</th><th>Pago</th><th class="der">Total</th><th></th></tr></thead>
          <tbody>${ultimas.map(v => `<tr>
            <td>${v.numero}${v.estado === 'anulada' ? ' <span class="badge badge-rojo">Anulada</span>' : ''}</td>
            <td>${fmtFecha(v.fecha)}</td>
            <td>${nombreMetodo(v.metodo)}</td>
            <td class="der"><b>${soles(v.total)}</b></td>
            <td><button class="icon-btn" data-action="verBoleta" data-id="${v.id}" title="Ver boleta">👁️</button></td>
          </tr>`).join('')}</tbody></table></div>`
          : '<div class="vacio">Aún no hay ventas registradas</div>'}
      </section>
      <section class="card">
        <h2>🕸️ Sin movimiento (últimos 30 días)</h2>
        ${sinMov.length
          ? `<ul class="top-list">${sinMov.map(p => `<li><span>${esc(p.nombre)}</span><b>${p.stock} u. en stock</b></li>`).join('')}</ul>`
          : '<div class="vacio">Todos los productos se vendieron recientemente 👍</div>'}
      </section>
    </div>`;
};

/* ---------- Editar la meta mensual ---------- */
ACCIONES.editarMeta = () => {
  const meta = leer('meta', 5000);
  abrirModal('🎯 Meta mensual de ventas', `
    <form data-form="meta" class="form-stack" novalidate>
      <label>Meta de ventas del mes (S/)<input name="meta" type="number" step="0.01" min="0" value="${meta}" required></label>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost" data-cerrar>Cancelar</button>
        <button class="btn btn-verde" type="submit">💾 Guardar meta</button>
      </div>
    </form>`);
};

FORMULARIOS.meta = form => {
  const v = form.elements.meta.value;
  if (!positivo(v)) return toast('La meta debe ser un número igual o mayor que 0', 'error');
  guardar('meta', redondear(Number(v)));
  cerrarModal();
  toast('Meta actualizada 🎯');
  refrescar();
};

/* ================= CATEGORÍAS: EDITAR ================= */

VISTAS.categorias = () => {
  const cats = leer('categorias', CATEGORIAS_BASE);
  const prods = leer('productos', []);
  return `
    <div class="toolbar">
      <form data-form="nuevaCategoria" class="inline-form" novalidate>
        <input name="nombre" placeholder="Nombre de la nueva categoría" maxlength="40" required>
        <button class="btn btn-primary" type="submit">➕ Agregar categoría</button>
      </form>
    </div>
    <div class="grid-cats">
      ${cats.map((c, i) => {
        const n = prods.filter(p => p.categoria === c).length;
        return `
        <div class="card cat-card lift" style="--c:${PALETA_CATS[i % PALETA_CATS.length]}">
          <div class="acciones-card">
            <button class="icon-btn" data-action="editarCategoria" data-nombre="${esc(c)}" title="Editar">✏️</button>
            <button class="icon-btn" data-action="eliminarCategoria" data-nombre="${esc(c)}" title="Eliminar">🗑️</button>
          </div>
          <span class="cat-ico">${emojiCat(c)}</span>
          <h3>${esc(c)}</h3>
          <small>${n} producto(s)</small>
        </div>`;
      }).join('')}
    </div>`;
};

ACCIONES.editarCategoria = el => {
  const viejo = el.dataset.nombre;
  abrirModal('✏️ Editar categoría', `
    <form data-form="editarCategoria" data-viejo="${esc(viejo)}" class="form-stack" novalidate>
      <label>Nuevo nombre<input name="nombre" value="${esc(viejo)}" maxlength="40" required></label>
      <p class="hint">Los productos de esta categoría se actualizarán automáticamente.</p>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost" data-cerrar>Cancelar</button>
        <button class="btn btn-verde" type="submit">💾 Guardar</button>
      </div>
    </form>`);
};

FORMULARIOS.editarCategoria = form => {
  const viejo = form.dataset.viejo;
  const nuevo = form.elements.nombre.value.trim();
  if (!nuevo) return toast('Escribe el nombre de la categoría', 'error');
  const cats = leer('categorias', CATEGORIAS_BASE);
  const repetida = nuevo.toLowerCase() !== viejo.toLowerCase() &&
    cats.some(c => c.toLowerCase() === nuevo.toLowerCase());
  if (repetida) return toast('Ya existe una categoría con ese nombre', 'error');

  guardar('categorias', cats.map(c => (c === viejo ? nuevo : c)));
  const prods = leer('productos', []);
  prods.forEach(p => { if (p.categoria === viejo) p.categoria = nuevo; });
  guardar('productos', prods);
  cerrarModal();
  toast('Categoría actualizada ✔');
  refrescar();
};

/* ================= PRODUCTOS: AJUSTE DE STOCK ================= */

/** Tarjetas de productos con botón extra 📦 para ajustar el stock. */
function tablaProductos() {   // sustituye a la función de pages-catalogo.js
  const lista = productosFiltrados();
  if (!lista.length) return '<div class="vacio">📭 No hay productos que coincidan con la búsqueda</div>';
  return `<div class="grid-productos">${lista.map(p => {
    const bajo = p.stock <= p.minimo;
    return `
    <article class="card producto lift ${bajo ? 'alerta' : ''}">
      <div class="thumb" data-img="prod-${p.id}">${emojiCat(p.categoria)}</div>
      <div class="acciones-card">
        <button class="icon-btn" data-action="ajustarStock" data-id="${p.id}" title="Ajustar stock">📦</button>
        <button class="icon-btn" data-action="editarProducto" data-id="${p.id}" title="Editar">✏️</button>
        <button class="icon-btn" data-action="eliminarProducto" data-id="${p.id}" title="Eliminar">🗑️</button>
      </div>
      <small>${esc(p.codigo)} · ${esc(p.categoria)}</small>
      <h3>${esc(p.nombre)}</h3>
      <div class="precios"><span>Compra ${soles(p.compra)}</span><strong>${soles(p.venta)}</strong></div>
      <div class="stock-line ${bajo ? 'stock-bajo' : ''}">Stock: <b>${p.stock}</b> · mínimo ${p.minimo} ${bajo ? '⚠️' : ''}</div>
    </article>`;
  }).join('')}</div>`;
}

ACCIONES.ajustarStock = el => {
  const p = leer('productos', []).find(x => x.id === el.dataset.id);
  if (!p) return;
  abrirModal('📦 Ajustar stock: ' + esc(p.nombre), `
    <p class="hint">Stock actual del sistema: <b>${p.stock}</b> · mínimo ${p.minimo}</p>
    <form data-form="ajustarStock" data-id="${p.id}" class="form-stack" novalidate>
      <label>Stock real contado<input name="nuevo" type="number" min="0" step="1" value="${p.stock}" required></label>
      <label>Motivo<input name="motivo" maxlength="80" placeholder="Ej. Conteo mensual, merma, rotura"></label>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost" data-cerrar>Cancelar</button>
        <button class="btn btn-verde" type="submit">✅ Ajustar</button>
      </div>
    </form>`);
};

FORMULARIOS.ajustarStock = form => {
  const v = form.elements.nuevo.value;
  if (v === '' || Number(v) < 0 || !Number.isInteger(Number(v))) {
    return toast('El stock debe ser un número entero igual o mayor que 0', 'error');
  }
  const nuevo = Number(v);
  const prods = leer('productos', []);
  const p = prods.find(x => x.id === form.dataset.id);
  if (!p) return toast('El producto no existe', 'error');
  const diferencia = nuevo - p.stock;
  if (diferencia === 0) { cerrarModal(); return toast('El stock ya tenía ese valor'); }

  p.stock = nuevo;
  const movs = leer('movimientos', []);
  movs.push({
    id: uid(), fecha: new Date().toISOString(), productoId: p.id, nombre: p.nombre,
    tipo: 'ajuste', cant: diferencia, saldo: nuevo,
    motivo: form.elements.motivo.value.trim() || 'Ajuste de inventario',
    usuario: S.usuario.nombre
  });
  guardar('productos', prods);
  guardar('movimientos', movs);
  cerrarModal();
  toast('Stock ajustado ✔ (' + (diferencia > 0 ? '+' : '') + diferencia + ')');
  refrescar();
};

/* ================= VENTAS: PRODUCTO NUEVO DESDE LA CAJA ================= */

VISTAS.ventas = () => `
  <div class="pos">
    <section class="card">
      <div class="toolbar">
        <input id="q-venta" class="buscador" type="search" placeholder="🔍 Buscar producto..." data-live="buscarVenta">
        <select id="cat-venta" data-live="buscarVenta" style="max-width:240px">${opcionesCategorias('', true)}</select>
        <button class="btn btn-azul btn-sm" data-action="nuevoProducto">➕ Producto nuevo</button>
      </div>
      <div id="lista-venta">${listaVenta()}</div>
    </section>
    <aside class="card carrito-card" id="carrito">${vistaCarrito()}</aside>
  </div>`;

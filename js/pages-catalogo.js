/* ============================================================
   pages-catalogo.js — Productos, Categorías e Inventario
   ============================================================ */

/* ================= PRODUCTOS ================= */

/** Productos que coinciden con el buscador y el filtro de categoría. */
function productosFiltrados() {
  const q = ($('#q-prod')?.value || '').trim().toLowerCase();
  const cat = $('#f-cat')?.value || '';
  return leer('productos', []).filter(p =>
    (!q || p.nombre.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q)) &&
    (!cat || p.categoria === cat));
}

/** Tarjetas de productos con foto, precios y stock. */
function tablaProductos() {
  const lista = productosFiltrados();
  if (!lista.length) return '<div class="vacio">📭 No hay productos que coincidan con la búsqueda</div>';
  return `<div class="grid-productos">${lista.map(p => {
    const bajo = p.stock <= p.minimo;
    return `
    <article class="card producto lift ${bajo ? 'alerta' : ''}">
      <div class="thumb" data-img="prod-${p.id}">${emojiCat(p.categoria)}</div>
      <div class="acciones-card">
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

VISTAS.productos = () => `
  <div class="toolbar">
    <input id="q-prod" class="buscador" type="search" placeholder="🔍 Buscar por nombre o código..." data-live="buscarProductos">
    <select id="f-cat" data-live="buscarProductos" style="max-width:260px">${opcionesCategorias('', true)}</select>
    <button class="btn btn-primary" data-action="nuevoProducto">➕ Nuevo producto</button>
  </div>
  <div id="tabla-productos">${tablaProductos()}</div>`;

BUSQUEDAS.buscarProductos = () => {
  $('#tabla-productos').innerHTML = tablaProductos();
  cargarImagenesDeProductos();
};

/** Formulario de producto. Si p tiene id, se muestra la foto actual. */
function formProducto(p = {}) {
  return `
  <form data-form="producto" data-id="${p.id || ''}" class="form-grid" novalidate>
    <label>Código<input name="codigo" value="${esc(p.codigo || '')}" required maxlength="20"></label>
    <label>Nombre<input name="nombre" value="${esc(p.nombre || '')}" required maxlength="80"></label>
    <label>Categoría<select name="categoria" required>${opcionesCategorias(p.categoria || '')}</select></label>
    <label>Precio de compra (S/)<input name="compra" type="number" step="0.01" min="0" value="${p.compra ?? ''}" required></label>
    <label>Precio de venta (S/)<input name="venta" type="number" step="0.01" min="0" value="${p.venta ?? ''}" required></label>
    <label>Stock<input name="stock" type="number" step="1" min="0" value="${p.stock ?? ''}" required></label>
    <label>Stock mínimo<input name="minimo" type="number" step="1" min="0" value="${p.minimo ?? ''}" required></label>
    <div class="foto-box">
      <div class="foto-preview" id="prev-foto" ${p.id ? `data-img="prod-${p.id}"` : ''}>${emojiCat(p.categoria)}</div>
      <div class="form-stack">
        <label class="btn btn-azul">📷 Cambiar foto
          <input type="file" accept="image/*" hidden data-change="previsualizar">
        </label>
        <small>Se mostrará una vista previa antes de guardar.</small>
      </div>
    </div>
    <div class="form-actions full">
      <button type="button" class="btn btn-ghost" data-cerrar>Cancelar</button>
      <button class="btn btn-verde" type="submit">💾 Guardar</button>
    </div>
  </form>`;
}

/** Vista previa de la foto elegida (aún no se guarda). */
CAMBIOS.previsualizar = input => {
  const f = input.files[0];
  if (!f) return;
  if (!f.type.startsWith('image/')) return toast('Selecciona una imagen (JPG, PNG, WEBP...)', 'error');
  S.fotoPendiente = f;
  $('#prev-foto').innerHTML = `<img src="${URL.createObjectURL(f)}" alt="Vista previa">`;
  toast('Vista previa lista 📷 Guarda para confirmar');
};

/** Valida los campos del producto. Devuelve un mensaje de error o '' si todo está bien. */
function validarProducto(d) {
  if (!d.codigo || !d.nombre) return 'El código y el nombre son obligatorios';
  if (!d.categoria) return 'Selecciona una categoría';
  const etiquetas = { compra: 'precio de compra', venta: 'precio de venta', stock: 'stock', minimo: 'stock mínimo' };
  for (const k of Object.keys(etiquetas)) {
    if (!positivo(d[k])) return `El ${etiquetas[k]} debe ser un número igual o mayor que 0`;
  }
  if (!Number.isInteger(Number(d.stock)) || !Number.isInteger(Number(d.minimo))) {
    return 'El stock y el stock mínimo deben ser números enteros';
  }
  return '';
}

ACCIONES.nuevoProducto = () => {
  S.fotoPendiente = null;
  abrirModal('➕ Nuevo producto', formProducto({}), cargarImagenesDeProductos);
};

ACCIONES.editarProducto = el => {
  const p = leer('productos', []).find(x => x.id === el.dataset.id);
  if (!p) return;
  S.fotoPendiente = null;
  abrirModal('✏️ Editar producto', formProducto(p), cargarImagenesDeProductos);
};

FORMULARIOS.producto = async form => {
  const f = form.elements;
  const d = {
    codigo: f.codigo.value.trim(), nombre: f.nombre.value.trim(), categoria: f.categoria.value,
    compra: f.compra.value, venta: f.venta.value, stock: f.stock.value, minimo: f.minimo.value
  };
  const error = validarProducto(d);
  if (error) return toast(error, 'error');

  const lista = leer('productos', []);
  const id = form.dataset.id;
  if (lista.some(p => p.codigo.toLowerCase() === d.codigo.toLowerCase() && p.id !== id)) {
    return toast('Ya existe un producto con ese código', 'error');
  }

  const datos = {
    codigo: d.codigo, nombre: d.nombre, categoria: d.categoria,
    compra: redondear(Number(d.compra)), venta: redondear(Number(d.venta)),
    stock: Math.floor(Number(d.stock)), minimo: Math.floor(Number(d.minimo))
  };
  let prod;
  if (id) {
    prod = lista.find(p => p.id === id);
    Object.assign(prod, datos);
  } else {
    prod = { id: uid(), ...datos, creado: new Date().toISOString() };
    lista.push(prod);
  }
  if (S.fotoPendiente) await DB.guardarImagen('prod-' + prod.id, S.fotoPendiente);
  guardar('productos', lista);
  S.fotoPendiente = null;
  cerrarModal();
  toast(id ? 'Producto actualizado ✔' : 'Producto agregado ✔');
  refrescar();
};

ACCIONES.eliminarProducto = async el => {
  const id = el.dataset.id;
  const p = leer('productos', []).find(x => x.id === id);
  if (!p) return;
  if (!(await confirmar(`¿Eliminar "${p.nombre}"? Esta acción no se puede deshacer.`))) return;
  guardar('productos', leer('productos', []).filter(x => x.id !== id));
  await DB.borrarImagen('prod-' + id);
  toast('Producto eliminado 🗑️');
  refrescar();
};

/* ================= CATEGORÍAS ================= */

const PALETA_CATS = ['#E31B23', '#1273E6', '#FFC20E', '#F7861E', '#1E9E2B', '#0B1F5C'];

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
          <button class="icon-btn" data-action="eliminarCategoria" data-nombre="${esc(c)}" title="Eliminar">🗑️</button>
          <span class="cat-ico">${emojiCat(c)}</span>
          <h3>${esc(c)}</h3>
          <small>${n} producto(s)</small>
        </div>`;
      }).join('')}
    </div>`;
};

FORMULARIOS.nuevaCategoria = form => {
  const nombre = form.elements.nombre.value.trim();
  if (!nombre) return toast('Escribe el nombre de la categoría', 'error');
  const cats = leer('categorias', CATEGORIAS_BASE);
  if (cats.some(c => c.toLowerCase() === nombre.toLowerCase())) return toast('Esa categoría ya existe', 'error');
  cats.push(nombre);
  guardar('categorias', cats);
  toast('Categoría agregada ✔');
  refrescar();
};

ACCIONES.eliminarCategoria = async el => {
  const nombre = el.dataset.nombre;
  const enUso = leer('productos', []).filter(p => p.categoria === nombre).length;
  if (enUso) return toast(`No se puede eliminar: hay ${enUso} producto(s) en esta categoría`, 'error');
  if (!(await confirmar(`¿Eliminar la categoría "${nombre}"?`))) return;
  guardar('categorias', leer('categorias', CATEGORIAS_BASE).filter(c => c !== nombre));
  toast('Categoría eliminada 🗑️');
  refrescar();
};

/* ================= INVENTARIO ================= */

/** Lista de productos con stock igual o menor al mínimo. */
function alertasStock(prods) {
  const bajos = prods.filter(p => p.stock <= p.minimo);
  if (!bajos.length) return '<div class="vacio">✅ Todo el stock está en orden</div>';
  return `<ul class="top-list">${bajos.map(p =>
    `<li><span>⚠️ ${esc(p.nombre)}</span><b class="stock-bajo">${p.stock} / mín. ${p.minimo}</b></li>`).join('')}</ul>`;
}

VISTAS.inventario = () => {
  const prods = leer('productos', []);
  const movs = leer('movimientos', []).slice().reverse().slice(0, 100);
  return `
    <div class="grid-2">
      <section class="card">
        <h2>📥 Registrar movimiento</h2>
        <form data-form="movimiento" class="form-stack" novalidate>
          <label>Producto<select name="producto" required>
            ${prods.map(p => `<option value="${p.id}">${esc(p.nombre)} (stock ${p.stock})</option>`).join('')}
          </select></label>
          <label>Tipo de movimiento<select name="tipo">
            <option value="entrada">Entrada (compra o reposición)</option>
            <option value="salida">Salida (merma, daño o uso interno)</option>
          </select></label>
          <label>Cantidad<input name="cantidad" type="number" min="1" step="1" required></label>
          <label>Motivo o comentario<input name="motivo" maxlength="80" placeholder="Ej. Compra a proveedor"></label>
          <button class="btn btn-primary" type="submit">Registrar movimiento</button>
        </form>
      </section>
      <section class="card">
        <h2>⚠️ Alertas de poco stock</h2>
        ${alertasStock(prods)}
      </section>
    </div>
    <section class="card">
      <h2>🧾 Historial de movimientos</h2>
      ${movs.length ? `
      <div class="table-wrap"><table class="tabla">
        <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th class="der">Cant.</th><th class="der">Saldo</th><th>Motivo</th><th>Usuario</th></tr></thead>
        <tbody>${movs.map(m => `<tr>
          <td>${fmtFecha(m.fecha)}</td>
          <td>${esc(m.nombre)}</td>
          <td><span class="badge ${m.cant > 0 ? 'badge-verde' : 'badge-naranja'}">${esc(m.tipo)}</span></td>
          <td class="der">${m.cant > 0 ? '+' : ''}${m.cant}</td>
          <td class="der">${m.saldo}</td>
          <td>${esc(m.motivo)}</td>
          <td>${esc(m.usuario)}</td>
        </tr>`).join('')}</tbody>
      </table></div>` : '<div class="vacio">Aún no hay movimientos</div>'}
    </section>`;
};

FORMULARIOS.movimiento = form => {
  const f = form.elements;
  const id = f.producto.value;
  const tipo = f.tipo.value;
  const n = Number(f.cantidad.value);
  const motivo = f.motivo.value.trim();
  if (!id) return toast('Selecciona un producto', 'error');
  if (!Number.isInteger(n) || n <= 0) return toast('La cantidad debe ser un número entero mayor que 0', 'error');

  const prods = leer('productos', []);
  const p = prods.find(x => x.id === id);
  if (!p) return toast('El producto no existe', 'error');
  if (tipo === 'salida' && n > p.stock) return toast(`No puedes sacar ${n} unidades: solo hay ${p.stock} en stock`, 'error');

  p.stock += tipo === 'entrada' ? n : -n;
  const movs = leer('movimientos', []);
  movs.push({
    id: uid(), fecha: new Date().toISOString(), productoId: p.id, nombre: p.nombre,
    tipo, cant: tipo === 'entrada' ? n : -n, saldo: p.stock,
    motivo: motivo || (tipo === 'entrada' ? 'Entrada de mercadería' : 'Salida de mercadería'),
    usuario: S.usuario.nombre
  });
  guardar('productos', prods);
  guardar('movimientos', movs);
  toast('Movimiento registrado ✔');
  refrescar();
};

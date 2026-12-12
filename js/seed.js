/* ============================================================
   seed.js — Datos de demostración
   20 productos peruanos con ilustraciones propias (SVG).
   Luego puedes reemplazar cada foto desde "Productos → Editar".
   ============================================================ */

// Categorías iniciales del minimarket
const CATEGORIAS_BASE = [
  'Abarrotes', 'Bebidas', 'Lácteos', 'Snacks', 'Frutas y verduras', 'Limpieza y cuidado personal'
];

// Emoji que representa cada categoría (se usa como respaldo visual)
const EMOJI_CATEGORIA = {
  'Abarrotes': '🛒', 'Bebidas': '🥤', 'Lácteos': '🥛', 'Snacks': '🍿',
  'Frutas y verduras': '🥬', 'Limpieza y cuidado personal': '🧴'
};

// Color de la ilustración según la categoría (colores del logo)
const COLOR_CATEGORIA = {
  'Abarrotes': '#F7861E', 'Bebidas': '#1273E6', 'Lácteos': '#FFC20E',
  'Snacks': '#E31B23', 'Frutas y verduras': '#1E9E2B', 'Limpieza y cuidado personal': '#0B1F5C'
};

// [código, nombre, categoría, precio compra, precio venta, stock, stock mínimo, emoji]
const PRODUCTOS_EJEMPLO = [
  ['P-001', 'Inca Kola 500 ml', 'Bebidas', 2.20, 3.50, 40, 10, '🥤'],
  ['P-002', 'Chicha morada 1 L', 'Bebidas', 3.00, 5.00, 12, 4, '🍹'],
  ['P-003', 'Agua mineral 625 ml', 'Bebidas', 1.00, 2.00, 50, 12, '💧'],
  ['P-004', 'Leche evaporada 410 g', 'Lácteos', 3.20, 4.50, 30, 8, '🥫'],
  ['P-005', 'Yogurt bebible fresa 1 L', 'Lácteos', 4.80, 7.00, 9, 5, '🥛'],
  ['P-006', 'Queso fresco 250 g', 'Lácteos', 7.50, 10.50, 6, 5, '🧀'],
  ['P-007', 'Mantequilla con sal 100 g', 'Lácteos', 3.10, 4.80, 15, 5, '🧈'],
  ['P-008', 'Arroz superior 1 kg', 'Abarrotes', 3.60, 4.90, 60, 15, '🍚'],
  ['P-009', 'Azúcar rubia 1 kg', 'Abarrotes', 2.80, 3.80, 25, 10, '🍬'],
  ['P-010', 'Aceite vegetal 900 ml', 'Abarrotes', 7.20, 9.90, 18, 6, '🫒'],
  ['P-011', 'Fideos spaghetti 500 g', 'Abarrotes', 2.40, 3.50, 35, 10, '🍝'],
  ['P-012', 'Lentejas 500 g', 'Abarrotes', 2.90, 4.20, 4, 8, '🥣'],
  ['P-013', 'Galletas de soda 200 g', 'Snacks', 1.90, 2.80, 28, 8, '🍪'],
  ['P-014', 'Chifles de plátano 100 g', 'Snacks', 1.50, 2.50, 20, 6, '🍌'],
  ['P-015', 'Canchita serrana 80 g', 'Snacks', 1.20, 2.00, 3, 6, '🌽'],
  ['P-016', 'Plátano de seda (kg)', 'Frutas y verduras', 2.00, 3.20, 30, 10, '🍌'],
  ['P-017', 'Limón sutil (kg)', 'Frutas y verduras', 3.00, 5.00, 14, 5, '🍋'],
  ['P-018', 'Papa amarilla (kg)', 'Frutas y verduras', 1.80, 2.90, 40, 12, '🥔'],
  ['P-019', 'Detergente en polvo 1 kg', 'Limpieza y cuidado personal', 8.50, 12.90, 11, 4, '🧼'],
  ['P-020', 'Shampoo 340 ml', 'Limpieza y cuidado personal', 10.00, 15.50, 2, 4, '🧴']
];

/**
 * Crea una ilustración SVG propia: fondo de color, rayos de sol
 * (inspirados en el logo) y el emoji del producto en el centro.
 */
function ilustracionSVG(emoji, color) {
  let rayos = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const x = (100 + Math.cos(a) * 150).toFixed(1);
    const y = (100 + Math.sin(a) * 150).toFixed(1);
    rayos += `<line x1="100" y1="100" x2="${x}" y2="${y}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <rect width="200" height="200" rx="28" fill="${color}"/>
    <g stroke="#fff" stroke-opacity=".3" stroke-width="8">${rayos}</g>
    <circle cx="100" cy="100" r="62" fill="#fff"/>
    <text x="100" y="100" font-size="64" text-anchor="middle" dominant-baseline="central">${emoji}</text>
  </svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}

/** Crea los 20 productos de ejemplo y sus imágenes en IndexedDB. */
async function seedProductos() {
  const lista = [];
  for (const [codigo, nombre, categoria, compra, venta, stock, minimo, emoji] of PRODUCTOS_EJEMPLO) {
    const id = uid();
    lista.push({ id, codigo, nombre, categoria, compra, venta, stock, minimo, creado: new Date().toISOString() });
    await DB.guardarImagen('prod-' + id, ilustracionSVG(emoji, COLOR_CATEGORIA[categoria]));
  }
  DB.set('productos', lista);
}

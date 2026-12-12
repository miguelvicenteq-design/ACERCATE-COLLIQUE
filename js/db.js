/* ============================================================
   db.js — Capa de persistencia
   - localStorage: productos, ventas, usuarios, configuración...
   - IndexedDB: imágenes (fotos de productos y logo)
   ============================================================ */
const DB = (() => {
  const PREFIJO = 'acf_';                 // prefijo para no mezclar con otras apps
  const NOMBRE_IDB = 'acercate-collique'; // nombre de la base IndexedDB
  const STORE_IMG = 'imagenes';           // almacén de imágenes
  let conexion = null;                    // conexión reutilizable a IndexedDB

  /* ---------- localStorage ---------- */

  /** Lee un valor guardado (convierte el JSON). Devuelve porDefecto si no existe. */
  function get(clave, porDefecto = null) {
    try {
      const raw = localStorage.getItem(PREFIJO + clave);
      return raw === null ? porDefecto : JSON.parse(raw);
    } catch (e) {
      console.warn('No se pudo leer la clave', clave, e);
      return porDefecto;
    }
  }

  /** Guarda un valor como JSON. */
  function set(clave, valor) {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
    return valor;
  }

  /** Elimina una clave. */
  function remove(clave) {
    localStorage.removeItem(PREFIJO + clave);
  }

  /* ---------- IndexedDB (imágenes) ---------- */

  /** Abre (o crea) la base de datos de imágenes. */
  function abrirIDB() {
    if (conexion) return Promise.resolve(conexion);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(NOMBRE_IDB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE_IMG);
      req.onsuccess = () => { conexion = req.result; resolve(conexion); };
      req.onerror = () => reject(req.error);
    });
  }

  /** Convierte una petición de IndexedDB en Promise. */
  function peticion(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  /** Guarda un Blob (imagen) con una clave. */
  async function guardarImagen(clave, blob) {
    const db = await abrirIDB();
    return peticion(db.transaction(STORE_IMG, 'readwrite').objectStore(STORE_IMG).put(blob, clave));
  }

  /** Lee un Blob (imagen) por su clave. Devuelve undefined si no existe. */
  async function leerImagen(clave) {
    const db = await abrirIDB();
    return peticion(db.transaction(STORE_IMG, 'readonly').objectStore(STORE_IMG).get(clave));
  }

  /** Borra una imagen. */
  async function borrarImagen(clave) {
    const db = await abrirIDB();
    return peticion(db.transaction(STORE_IMG, 'readwrite').objectStore(STORE_IMG).delete(clave));
  }

  /** Devuelve todas las imágenes como [{k, v}] (para la copia de seguridad). */
  async function listarImagenes() {
    const db = await abrirIDB();
    const store = db.transaction(STORE_IMG, 'readonly').objectStore(STORE_IMG);
    const [claves, valores] = await Promise.all([peticion(store.getAllKeys()), peticion(store.getAll())]);
    return claves.map((k, i) => ({ k, v: valores[i] }));
  }

  /** Borra todas las imágenes (al importar una copia de seguridad). */
  async function vaciarImagenes() {
    const db = await abrirIDB();
    return peticion(db.transaction(STORE_IMG, 'readwrite').objectStore(STORE_IMG).clear());
  }

  return {
    PREFIJO, get, set, remove,
    guardarImagen, leerImagen, borrarImagen, listarImagenes, vaciarImagenes
  };
})();

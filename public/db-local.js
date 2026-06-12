// Manejador local de IndexedDB
const DB_NAME = 'FocaPOS_DB';
const DB_VERSION = 2;

let db;

function initLocalDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (e) => {
      console.error('Error abriendo IndexedDB:', e);
      reject(e);
    };

    request.onsuccess = (e) => {
      db = e.target.result;
      console.log('IndexedDB inicializado con éxito');
      resolve(db);
    };

    request.onupgradeneeded = (e) => {
      const localDb = e.target.result;
      
      // Catálogos principales (Caché local)
      if (!localDb.objectStoreNames.contains('productos')) {
        localDb.createObjectStore('productos', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('categorias')) {
        localDb.createObjectStore('categorias', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('clientes')) {
        localDb.createObjectStore('clientes', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('proveedores')) {
        localDb.createObjectStore('proveedores', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('promociones')) {
        localDb.createObjectStore('promociones', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('configuracion')) {
        localDb.createObjectStore('configuracion', { keyPath: 'empresa_id' });
      }

      // Colas de sincronización offline (Datos pendientes de subida a Supabase)
      if (!localDb.objectStoreNames.contains('ventas_offline')) {
        localDb.createObjectStore('ventas_offline', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('pagos_credito_offline')) {
        localDb.createObjectStore('pagos_credito_offline', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('gastos_offline')) {
        localDb.createObjectStore('gastos_offline', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('auditoria_offline')) {
        localDb.createObjectStore('auditoria_offline', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('movimientos_caja_offline')) {
        localDb.createObjectStore('movimientos_caja_offline', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('inventario_rapido_offline')) {
        localDb.createObjectStore('inventario_rapido_offline', { keyPath: 'id' });
      }
      if (!localDb.objectStoreNames.contains('proveedores_offline')) {
        localDb.createObjectStore('proveedores_offline', { keyPath: 'id' });
      }
    };
  });
}

// Helpers CRUD genéricos para IndexedDB
function dbPut(storeName, data) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(data);
    request.onsuccess = () => resolve(true);
    request.onerror = (e) => reject(e);
  });
}

function dbGetAll(storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = (e) => reject(e);
  });
}

function dbGet(storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = (e) => reject(e);
  });
}

function dbDelete(storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(key);
    request.onsuccess = () => resolve(true);
    request.onerror = (e) => reject(e);
  });
}

function dbClear(storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.clear();
    request.onsuccess = () => resolve(true);
    request.onerror = (e) => reject(e);
  });
}

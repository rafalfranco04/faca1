// Supabase Client Wrapper and Offline Synchronizer
// IMPORTANT: Variable named supabaseClient to avoid conflict with window.supabase CDN object
let supabaseClient = null;

function initSupabase() {
  const url = localStorage.getItem('supabase_url');
  const key = localStorage.getItem('supabase_key');
  const SupabaseLib = window.supabase;

  if (url && key && SupabaseLib && SupabaseLib.createClient) {
    if (window.supabaseClientInstance && url === window.supabaseClientInstanceUrl && key === window.supabaseClientInstanceKey) {
      supabaseClient = window.supabaseClientInstance;
    } else {
      window.supabaseClientInstanceUrl = url;
      window.supabaseClientInstanceKey = key;
      window.supabaseClientInstance = SupabaseLib.createClient(url, key);
      supabaseClient = window.supabaseClientInstance;
    }
    console.log('[Supabase] Cliente inicializado y compartido correctamente.');
    return true;
  }

  console.warn('[Supabase] No se pudo inicializar. URL:', url, '| Lib disponible:', !!SupabaseLib);
  return false;
}

// Comprobar estado de conexión online
function isOnline() {
  return navigator.onLine;
}

// Descargar catálogos y guardarlos en IndexedDB
async function downloadCatalogs() {
  if (!supabaseClient || !isOnline()) return;

  try {
    const userCompanyId = localStorage.getItem('empresa_id');
    if (!userCompanyId) return;

    // 1. Productos
    const { data: productos, error: errProd } = await supabaseClient
      .from('productos')
      .select('*')
      .eq('empresa_id', userCompanyId);

    if (!errProd && productos) {
      await dbClear('productos');
      for (const prod of productos) { await dbPut('productos', prod); }
    }

    // 2. Categorías
    const { data: categorias, error: errCat } = await supabaseClient
      .from('categorias')
      .select('*')
      .eq('empresa_id', userCompanyId);

    if (!errCat && categorias) {
      await dbClear('categorias');
      for (const cat of categorias) { await dbPut('categorias', cat); }
    }

    // 3. Clientes
    const { data: clientes, error: errCli } = await supabaseClient
      .from('clientes')
      .select('*')
      .eq('empresa_id', userCompanyId);

    if (!errCli && clientes) {
      await dbClear('clientes');
      for (const cli of clientes) { await dbPut('clientes', cli); }
    }

    // 4. Promociones
    const { data: promociones, error: errPromo } = await supabaseClient
      .from('promociones')
      .select('*')
      .eq('empresa_id', userCompanyId);

    if (!errPromo && promociones) {
      await dbClear('promociones');
      for (const promo of promociones) { await dbPut('promociones', promo); }
    }

    // 5. Proveedores
    const { data: proveedores, error: errProv } = await supabaseClient
      .from('proveedores')
      .select('*')
      .eq('empresa_id', userCompanyId);

    if (!errProv && proveedores) {
      await dbClear('proveedores');
      for (const prov of proveedores) { await dbPut('proveedores', prov); }
    }

    console.log('[Supabase] Catálogos sincronizados correctamente.');
  } catch (error) {
    console.error('[Supabase] Error descargando catálogos:', error);
  }
}

// Sincronizar transacciones pendientes locales hacia Supabase
async function syncOfflineData() {
  if (!supabaseClient || !isOnline()) return;

  try {
    // 1. Ventas offline
    const ventas = await dbGetAll('ventas_offline');
    for (const venta of ventas) {
      const { detalles, ...ventaData } = venta;
      const { error: errVenta } = await supabaseClient.from('ventas').insert([ventaData]);
      if (!errVenta) {
        const { error: errDetalles } = await supabaseClient.from('detalle_ventas').insert(detalles);
        if (!errDetalles) await dbDelete('ventas_offline', venta.id);
      }
    }

    // 2. Abonos offline
    const abonos = await dbGetAll('pagos_credito_offline');
    for (const abono of abonos) {
      const { error } = await supabaseClient.from('pagos_credito').insert([abono]);
      if (!error) await dbDelete('pagos_credito_offline', abono.id);
    }

    // 3. Gastos offline
    const gastos = await dbGetAll('gastos_offline');
    for (const gasto of gastos) {
      const { error } = await supabaseClient.from('gastos').insert([gasto]);
      if (!error) await dbDelete('gastos_offline', gasto.id);
    }

    // 4. Movimientos caja offline
    const movimientos = await dbGetAll('movimientos_caja_offline');
    for (const mov of movimientos) {
      const { error } = await supabaseClient.from('movimientos_caja').insert([mov]);
      if (!error) await dbDelete('movimientos_caja_offline', mov.id);
    }

    // 5. Proveedores offline
    const proveedoresOff = await dbGetAll('proveedores_offline');
    for (const prov of proveedoresOff) {
      const { error } = await supabaseClient.from('proveedores').insert([prov]);
      if (!error) await dbDelete('proveedores_offline', prov.id);
    }

    console.log('[Supabase] Transacciones offline sincronizadas.');
  } catch (error) {
    console.error('[Supabase] Error en sincronización offline:', error);
  }
}

// Monitorear red para auto-sincronización
window.addEventListener('online', () => {
  console.log('[Supabase] Conexión restablecida. Sincronizando...');
  syncOfflineData().then(downloadCatalogs);
  if (window.showNotification) {
    window.showNotification('Conexión restablecida. Sincronizando base de datos...', 'success');
  }
});

window.addEventListener('offline', () => {
  console.warn('[Supabase] Sin conexión. Modo offline activado.');
  if (window.showNotification) {
    window.showNotification('Sin conexión a Internet. Trabajando en modo local (Offline).', 'warning');
  }
});

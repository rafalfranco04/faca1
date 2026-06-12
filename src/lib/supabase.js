// Singleton wrapper for Supabase client
export const getSupabaseClient = () => {
  const url = localStorage.getItem('supabase_url');
  const key = localStorage.getItem('supabase_key');

  if (window.supabaseClientInstance && url === window.supabaseClientInstanceUrl && key === window.supabaseClientInstanceKey) {
    return window.supabaseClientInstance;
  }

  // The CDN exposes the library as window.supabase
  const SupabaseLib = window.supabase;

  if (url && key && SupabaseLib && SupabaseLib.createClient) {
    window.supabaseClientInstanceUrl = url;
    window.supabaseClientInstanceKey = key;
    window.supabaseClientInstance = SupabaseLib.createClient(url, key);
    console.log('[Supabase Singleton] Cliente inicializado correctamente en el ámbito global.');
    return window.supabaseClientInstance;
  }

  console.warn('[Supabase Singleton] No se pudo inicializar. URL:', url, '| Lib disponible:', !!SupabaseLib);
  return null;
};

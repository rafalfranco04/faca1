import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';

// Inicializar credenciales de Supabase del proyecto si no existen
const defaultSupabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://lovqiwxaptqkjgbqpvpk.supabase.co';
const defaultSupabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvdnFpd3hhcHRxa2pnYnFwdnBrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA1ODg2NjIsImV4cCI6MjA5NjE2NDY2Mn0.8zaHecc_0qe-F5fM9MmmKFepZd3WM_krrfJsJ4p0XjE';

if (!localStorage.getItem('supabase_url')) {
  localStorage.setItem('supabase_url', defaultSupabaseUrl);
}
if (!localStorage.getItem('supabase_key')) {
  localStorage.setItem('supabase_key', defaultSupabaseKey);
}

const currentEmpresaId = localStorage.getItem('empresa_id');
if (!currentEmpresaId || currentEmpresaId === 'simulated-uuid') {
  localStorage.setItem('empresa_id', 'd974df7e-8c31-4198-84bb-73132e4d0d0f');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

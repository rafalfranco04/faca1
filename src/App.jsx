import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import AdminLayout from './layouts/AdminLayout';
import ProductsPage from './pages/admin/ProductsPage';
import InventoryPage from './pages/admin/InventoryPage';
import ProvidersPage from './pages/admin/ProvidersPage';
import AuditPage from './pages/admin/AuditPage';
import PromotionsPage from './pages/admin/PromotionsPage';
import CategoriasPage from './pages/admin/CategoriasPage';
import CombosPage from './pages/admin/CombosPage';
import CajaPage from './pages/CajaPage';
import ClienteDisplayPage from './pages/ClienteDisplayPage';
import EnvasesPage from './pages/admin/EnvasesPage';
import VentasPage from './pages/admin/VentasPage';
import DashboardPage from './pages/admin/DashboardPage';
import UsuariosPage from './pages/admin/UsuariosPage';
import ReportesPage from './pages/admin/ReportesPage';
import ComprasPage from './pages/admin/ComprasPage';

// Componentes temporales para las rutas que aún no migramos
const UnderConstruction = ({ title }) => (
  <div style={{ 
    padding: '3rem 2rem', 
    backgroundColor: 'white', 
    borderRadius: '1rem', 
    border: '1px solid var(--admin-border)', 
    textAlign: 'center',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
  }}>
    <h2 style={{ color: 'var(--admin-text)', marginBottom: '0.5rem', fontWeight: 600 }}>{title}</h2>
    <p style={{ color: 'var(--admin-text-muted)', fontSize: '0.95rem' }}>Esta sección se encuentra actualmente en desarrollo y estará disponible pronto.</p>
  </div>
);

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/registro" replace />} />
      <Route path="/registro" element={<AuthPage />} />
      
      {/* Rutas de Administración */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="productos" element={<ProductsPage />} />
        <Route path="inventario" element={<InventoryPage />} />
        <Route path="proveedores" element={<ProvidersPage />} />
        <Route path="auditoria" element={<AuditPage />} />
        <Route path="promociones" element={<PromotionsPage />} />
        <Route path="categorias" element={<CategoriasPage />} />
        <Route path="combos" element={<CombosPage />} />
        <Route path="ventas" element={<VentasPage />} />
        <Route path="usuarios" element={<UsuariosPage />} />
        <Route path="envases" element={<EnvasesPage />} />
        <Route path="reportes" element={<ReportesPage />} />
        <Route path="compras" element={<ComprasPage />} />
      </Route>

      {/* Ruta de Caja (POS) */}
      <Route path="/caja" element={<CajaPage />} />
      
      {/* Ruta de Pantalla Cliente */}
      <Route path="/cliente-display" element={<ClienteDisplayPage />} />
    </Routes>
  );
}

export default App;

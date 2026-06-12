import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  Package, 
  Tags, 
  Tag, 
  LogOut, 
  Menu, 
  X, 
  LayoutDashboard,
  Users,
  ShoppingCart,
  ClipboardList,
  Truck,
  ShieldAlert,
  Percent,
  Boxes,
  RotateCcw,
  FileText,
  Receipt
} from 'lucide-react';
import '../admin.css'; // Importamos los estilos del admin

const AdminLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const session = localStorage.getItem('user_session');
    if (!session) {
      navigate('/registro');
      return;
    }
    const user = JSON.parse(session);
    if (String(user.rol_id) === '3') {
      alert('No tiene permisos para acceder a este módulo.');
      navigate('/caja');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('user_session');
    navigate('/registro');
  };

  const navItems = [
    { name: 'Dashboard', path: '/admin', icon: <LayoutDashboard size={20} />, end: true },
    { name: 'Productos', path: '/admin/productos', icon: <Package size={20} /> },
    { name: 'Combos', path: '/admin/combos', icon: <Boxes size={20} /> },
    { name: 'Inventario', path: '/admin/inventario', icon: <ClipboardList size={20} /> },
    { name: 'Proveedores', path: '/admin/proveedores', icon: <Truck size={20} /> },
    { name: 'Categorías', path: '/admin/categorias', icon: <Tags size={20} /> },
    { name: 'Ventas', path: '/admin/ventas', icon: <ShoppingCart size={20} /> },
    { name: 'Compras', path: '/admin/compras', icon: <Receipt size={20} /> },
    { name: 'Promociones', path: '/admin/promociones', icon: <Percent size={20} /> },
    { name: 'Envases', path: '/admin/envases', icon: <RotateCcw size={20} /> },
    { name: 'Reportes', path: '/admin/reportes', icon: <FileText size={20} /> },
    { name: 'Auditoría', path: '/admin/auditoria', icon: <ShieldAlert size={20} /> },
    { name: 'Usuarios', path: '/admin/usuarios', icon: <Users size={20} /> },
  ];

  return (
    <div className="admin-layout">
      {/* Sidebar Overlay on Mobile */}
      {!isSidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(true)}></div>
      )}

      {/* Sidebar */}
      <aside className={`admin-sidebar ${isSidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="logo-container">
            <span className="logo-text">FOCA POS</span>
          </div>
          <button className="toggle-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          <ul>
            {navItems.map((item) => (
              <li key={item.path}>
                <NavLink 
                  to={item.path} 
                  end={item.end}
                  className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
                  title={!isSidebarOpen ? item.name : ''}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {isSidebarOpen && <span className="nav-text">{item.name}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout} title={!isSidebarOpen ? 'Cerrar Sesión' : ''}>
            <LogOut size={20} />
            {isSidebarOpen && <span>Cerrar Sesión</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main-content">
        <header className="admin-header">
          <button className="mobile-menu-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            <Menu size={24} />
          </button>
          <div className="header-user-info">
            <span className="user-role">Administrador</span>
            <div className="user-avatar">AD</div>
          </div>
        </header>

        <div className="admin-page-content">
          {/* Aquí se renderizan las sub-rutas */}
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;

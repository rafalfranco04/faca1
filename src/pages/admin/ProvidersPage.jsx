import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Phone, Mail, MapPin } from 'lucide-react';
import { fetchProveedores, createProveedor, updateProveedor, deleteProveedor } from '../../services/supabaseProveedores';
import ProveedorFormModal from '../../components/admin/ProveedorFormModal';

const ProvidersPage = () => {
  const [proveedores, setProveedores] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProveedor, setSelectedProveedor] = useState(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await fetchProveedores();
      setProveedores(data || []);
    } catch (error) {
      console.error('Error cargando proveedores:', error);
      alert('Hubo un error cargando los proveedores.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenModal = (proveedor = null) => {
    setSelectedProveedor(proveedor);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProveedor(null);
  };

  const handleSaveProveedor = async (formData) => {
    try {
      if (selectedProveedor) {
        await updateProveedor(selectedProveedor.id, formData);
      } else {
        await createProveedor(formData);
      }
      handleCloseModal();
      loadData();
    } catch (error) {
      console.error('Error guardando proveedor:', error);
      alert('No se pudo guardar el proveedor.');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este proveedor?')) {
      try {
        await deleteProveedor(id);
        loadData();
      } catch (error) {
        console.error('Error eliminando proveedor:', error);
        alert('No se pudo eliminar el proveedor. Verifica que no tenga productos asociados.');
      }
    }
  };

  const filteredProveedores = proveedores.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.correo && p.correo.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Gestión de Proveedores</h1>
        <button className="btn-primary" onClick={(e) => { e.stopPropagation(); handleOpenModal(); }}>
          <Plus size={18} />
          Nuevo Proveedor
        </button>
      </div>

      <div className="table-container">
        {/* Controles de tabla */}
        <div style={{ padding: '1.5rem', display: 'flex', gap: '1rem', borderBottom: '1px solid var(--admin-border)' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Buscar por nombre o correo..." 
              style={{ paddingLeft: '2.5rem' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Tabla */}
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Contacto</th>
                <th>Dirección</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '3rem' }}>Cargando proveedores...</td>
                </tr>
              ) : filteredProveedores.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron proveedores.
                  </td>
                </tr>
              ) : (
                filteredProveedores.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.nombre}</td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        {p.contacto && <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--admin-text)' }}>{p.contacto}</div>}
                        {p.telefono && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                            <Phone size={14} className="text-muted" style={{ color: 'var(--admin-text-muted)' }} />
                            <span>{p.telefono}</span>
                          </div>
                        )}
                        {p.correo && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                            <Mail size={14} className="text-muted" style={{ color: 'var(--admin-text-muted)' }} />
                            <span>{p.correo}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      {p.direccion ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                          <MapPin size={14} className="text-muted" style={{ color: 'var(--admin-text-muted)' }} />
                          <span>{p.direccion}</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td>
                      <span className={`status-badge status-${p.estado || 'activo'}`}>
                        {p.estado === 'inactivo' ? 'Inactivo' : 'Activo'}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleOpenModal(p); }} title="Editar">
                          <Edit2 size={18} />
                        </button>
                        <button className="btn-icon delete" onClick={() => handleDelete(p.id)} title="Eliminar">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ProveedorFormModal 
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveProveedor}
        proveedor={selectedProveedor}
      />
    </div>
  );
};

export default ProvidersPage;

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, X } from 'lucide-react';
import { fetchMarcas, createMarca, updateMarca, deleteMarca } from '../../services/supabaseProducts';

const MarcasPage = () => {
  const [marcas, setMarcas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMarca, setSelectedMarca] = useState(null);
  const [formData, setFormData] = useState({ nombre: '', descripcion: '', estado: 'activo' });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await fetchMarcas();
      setMarcas(data || []);
    } catch (error) {
      console.error('Error cargando marcas:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenModal = (e, marca = null) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSelectedMarca(marca);
    if (marca) {
      setFormData({
        nombre: marca.nombre || '',
        descripcion: marca.descripcion || '',
        estado: marca.estado || 'activo'
      });
    } else {
      setFormData({ nombre: '', descripcion: '', estado: 'activo' });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedMarca(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedMarca) {
        await updateMarca(selectedMarca.id, formData);
      } else {
        await createMarca(formData);
      }
      handleCloseModal();
      loadData();
    } catch (error) {
      console.error('Error guardando marca:', error);
      alert('No se pudo guardar la marca.');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta marca?')) {
      try {
        await deleteMarca(id);
        loadData();
      } catch (error) {
        console.error('Error eliminando marca:', error);
        alert('No se pudo eliminar la marca. Verifica que no tenga productos asociados.');
      }
    }
  };

  const filtered = marcas.filter(m => 
    m.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (m.descripcion && m.descripcion.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Gestión de Marcas</h1>
        <button className="btn-primary" onClick={(e) => handleOpenModal(e)}>
          <Plus size={18} />
          Nueva Marca
        </button>
      </div>

      <div className="table-container">
        {/* Controles */}
        <div style={{ padding: '1.5rem', display: 'flex', gap: '1rem', borderBottom: '1px solid var(--admin-border)' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Buscar por nombre o descripción..." 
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
                <th>Descripción</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '3rem' }}>Cargando marcas...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron marcas.
                  </td>
                </tr>
              ) : (
                filtered.map(m => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 600 }}>{m.nombre}</td>
                    <td>{m.descripcion || '-'}</td>
                    <td>
                      <span className={`status-badge status-${m.estado}`}>
                        {m.estado === 'activo' ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                        <button className="btn-icon" onClick={(e) => handleOpenModal(e, m)} title="Editar">
                          <Edit2 size={18} />
                        </button>
                        <button className="btn-icon delete" onClick={() => handleDelete(m.id)} title="Eliminar">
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

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) handleCloseModal(); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedMarca ? 'Editar Marca' : 'Nueva Marca'}</h3>
              <button className="modal-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body form-grid">
                
                <div className="form-group full-width">
                  <label className="form-label">Nombre de la Marca</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    name="nombre" 
                    value={formData.nombre} 
                    onChange={handleChange} 
                    required 
                    placeholder="EJ: Coca Cola, Nestlé..." 
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Descripción</label>
                  <textarea 
                    className="form-textarea" 
                    name="descripcion" 
                    value={formData.descripcion} 
                    onChange={handleChange} 
                    placeholder="Detalles sobre esta marca..."
                  ></textarea>
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Estado</label>
                  <select 
                    className="form-select" 
                    name="estado" 
                    value={formData.estado} 
                    onChange={handleChange}
                  >
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>

              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={handleCloseModal}>Cancelar</button>
                <button type="submit" className="btn-primary">
                  Nueva Marca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarcasPage;

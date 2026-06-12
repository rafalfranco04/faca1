import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, X } from 'lucide-react';
import { fetchCategorias, createCategoria, updateCategoria, deleteCategoria } from '../../services/supabaseProducts';

const CategoriasPage = () => {
  const [categorias, setCategorias] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategoria, setSelectedCategoria] = useState(null);
  const [formData, setFormData] = useState({ nombre: '', descripcion: '', estado: 'activo' });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await fetchCategorias();
      setCategorias(data || []);
    } catch (error) {
      console.error('Error cargando categorías:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenModal = (e, cat = null) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSelectedCategoria(cat);
    if (cat) {
      setFormData({
        nombre: cat.nombre || '',
        descripcion: cat.descripcion || '',
        estado: cat.estado || 'activo'
      });
    } else {
      setFormData({ nombre: '', descripcion: '', estado: 'activo' });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCategoria(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedCategoria) {
        await updateCategoria(selectedCategoria.id, formData);
      } else {
        await createCategoria(formData);
      }
      handleCloseModal();
      loadData();
    } catch (error) {
      console.error('Error guardando categoría:', error);
      alert('No se pudo guardar la categoría.');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta categoría?')) {
      try {
        await deleteCategoria(id);
        loadData();
      } catch (error) {
        console.error('Error eliminando categoría:', error);
        alert('No se pudo eliminar la categoría. Verifica que no tenga productos asociados.');
      }
    }
  };

  const filtered = categorias.filter(c => 
    c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.descripcion && c.descripcion.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Gestión de Categorías</h1>
        <button className="btn-primary" onClick={(e) => handleOpenModal(e)}>
          <Plus size={18} />
          Nueva Categoría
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
                  <td colSpan="4" style={{ textAlign: 'center', padding: '3rem' }}>Cargando categorías...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron categorías.
                  </td>
                </tr>
              ) : (
                filtered.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.nombre}</td>
                    <td>{c.descripcion || '-'}</td>
                    <td>
                      <span className={`status-badge status-${c.estado}`}>
                        {c.estado === 'activo' ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                        <button className="btn-icon" onClick={(e) => handleOpenModal(e, c)} title="Editar">
                          <Edit2 size={18} />
                        </button>
                        <button className="btn-icon delete" onClick={() => handleDelete(c.id)} title="Eliminar">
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
              <h3>{selectedCategoria ? 'Editar Categoría' : 'Nueva Categoría'}</h3>
              <button className="modal-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body form-grid">
                
                <div className="form-group full-width">
                  <label className="form-label">Nombre de la Categoría</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    name="nombre" 
                    value={formData.nombre} 
                    onChange={handleChange} 
                    required 
                    placeholder="EJ: Bebidas, Lácteos..." 
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Descripción</label>
                  <textarea 
                    className="form-textarea" 
                    name="descripcion" 
                    value={formData.descripcion} 
                    onChange={handleChange} 
                    placeholder="Detalles sobre esta categoría..."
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
                  Nueva Categoría
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoriasPage;

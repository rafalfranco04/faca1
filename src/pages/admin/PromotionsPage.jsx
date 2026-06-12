import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Calendar, Percent, Tags } from 'lucide-react';
import { fetchPromociones, createPromocion, updatePromocion, deletePromocion } from '../../services/supabasePromociones';
import PromocionFormModal from '../../components/admin/PromocionFormModal';

const PromotionsPage = () => {
  const [promociones, setPromociones] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPromocion, setSelectedPromocion] = useState(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await fetchPromociones();
      setPromociones(data || []);
    } catch (error) {
      console.error('Error cargando promociones:', error);
      alert('Hubo un error cargando las promociones.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenModal = (promocion = null) => {
    setSelectedPromocion(promocion);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedPromocion(null);
  };

  const handleSavePromocion = async (formData) => {
    try {
      if (selectedPromocion) {
        await updatePromocion(selectedPromocion.id, formData);
      } else {
        await createPromocion(formData);
      }
      handleCloseModal();
      loadData();
    } catch (error) {
      console.error('Error guardando promoción:', error);
      alert('No se pudo guardar la promoción.');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta promoción?')) {
      try {
        await deletePromocion(id);
        loadData();
      } catch (error) {
        console.error('Error eliminando promoción:', error);
        alert('No se pudo eliminar la promoción.');
      }
    }
  };

  const getPromotionDetailsString = (p) => {
    const details = p.detalles || {};
    const countProducts = details.producto_ids ? details.producto_ids.length : 0;
    const scopeStr = countProducts === 0 ? 'Todos los productos' : `${countProducts} producto(s) seleccionado(s)`;

    switch (p.tipo) {
      case 'porcentaje':
        return {
          desc: `${details.valor}% de Descuento`,
          scope: scopeStr
        };
      case 'monto':
        return {
          desc: `Descuento fijo de $${Number(details.valor).toFixed(2)}`,
          scope: scopeStr
        };
      case 'lleva_x_paga_y':
        return {
          desc: `Lleva ${details.lleva} y paga ${details.paga} (Ej: ${details.lleva}x${details.paga})`,
          scope: scopeStr
        };
      default:
        return {
          desc: 'Detalles personalizados',
          scope: scopeStr
        };
    }
  };

  const filteredPromociones = promociones.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Gestión de Promociones</h1>
        <button className="btn-primary" onClick={(e) => { e.stopPropagation(); handleOpenModal(); }}>
          <Plus size={18} />
          Nueva Promoción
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
              placeholder="Buscar por nombre..." 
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
                <th>Promoción</th>
                <th>Tipo</th>
                <th>Configuración / Regla</th>
                <th>Alcance</th>
                <th>Vigencia</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem' }}>Cargando promociones...</td>
                </tr>
              ) : filteredPromociones.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron promociones.
                  </td>
                </tr>
              ) : (
                filteredPromociones.map(p => {
                  const info = getPromotionDetailsString(p);
                  return (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.nombre}</td>
                      <td>
                        <span style={{
                          padding: '0.2rem 0.6rem',
                          borderRadius: '1rem',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          backgroundColor: p.tipo === 'porcentaje' ? '#E0E7FF' : p.tipo === 'monto' ? '#ECFDF5' : '#FEF3C7',
                          color: p.tipo === 'porcentaje' ? '#3730A3' : p.tipo === 'monto' ? '#047857' : '#92400E'
                        }}>
                          {p.tipo.toUpperCase().replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td style={{ fontWeight: 500 }}>{info.desc}</td>
                      <td style={{ color: 'var(--admin-text-muted)', fontSize: '0.85rem' }}>{info.scope}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.85rem' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Calendar size={13} color="var(--admin-text-muted)" />
                            {new Date(p.fecha_inicio + 'T00:00:00').toLocaleDateString()} al {new Date(p.fecha_fin + 'T00:00:00').toLocaleDateString()}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge ${p.activo ? 'status-activo' : 'status-inactivo'}`}>
                          {p.activo ? 'Activa' : 'Inactiva'}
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PromocionFormModal 
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSavePromocion}
        promocion={selectedPromocion}
      />
    </div>
  );
};

export default PromotionsPage;

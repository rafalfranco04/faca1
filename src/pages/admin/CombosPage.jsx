import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Save, X, Image as ImageIcon } from 'lucide-react';
import { fetchCombos, createCombo, updateCombo, deleteCombo, fetchProductos, uploadProductImage } from '../../services/supabaseProducts';

const CombosPage = () => {
  const [combos, setCombos] = useState([]);
  const [productos, setProductos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCombo, setSelectedCombo] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    precio_venta: '',
    estado: 'activo',
    imagen_url: ''
  });
  const [comboDetalles, setComboDetalles] = useState([]); // Array of { producto_id, cantidad }

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [combosData, prodsData] = await Promise.all([
        fetchCombos(),
        fetchProductos()
      ]);
      setCombos(combosData || []);
      setProductos(prodsData || []);
    } catch (error) {
      console.error('Error cargando combos:', error);
      alert('Hubo un error cargando los datos.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenModal = (combo = null) => {
    if (combo) {
      setSelectedCombo(combo);
      setFormData({
        nombre: combo.nombre || '',
        descripcion: combo.descripcion || '',
        precio_venta: combo.precio_venta !== undefined && combo.precio_venta !== null ? String(combo.precio_venta) : '',
        estado: combo.estado || 'activo',
        imagen_url: combo.imagen_url || ''
      });
      setComboDetalles(
        (combo.combo_detalles || []).map(det => ({
          producto_id: det.producto_id,
          cantidad: det.cantidad
        }))
      );
    } else {
      setSelectedCombo(null);
      setFormData({
        nombre: '',
        descripcion: '',
        precio_venta: '',
        estado: 'activo',
        imagen_url: ''
      });
      setComboDetalles([]);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCombo(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const url = await uploadProductImage(file);
      setFormData(prev => ({ ...prev, imagen_url: url }));
    } catch (err) {
      console.error(err);
      alert('Error al subir la imagen');
    } finally {
      setIsUploading(false);
    }
  };

  // Add product to details
  const handleAddProduct = () => {
    setComboDetalles(prev => [...prev, { producto_id: '', cantidad: 1 }]);
  };

  // Remove product from details
  const handleRemoveProduct = (index) => {
    setComboDetalles(prev => prev.filter((_, idx) => idx !== index));
  };

  // Update product detail fields
  const handleDetailChange = (index, field, value) => {
    const updated = [...comboDetalles];
    if (field === 'cantidad') {
      updated[index][field] = parseFloat(value) || '';
    } else {
      updated[index][field] = value;
    }
    setComboDetalles(updated);
  };

  // Save Combo
  const handleSaveCombo = async (e) => {
    e.preventDefault();
    if (comboDetalles.length === 0) {
      alert('Por favor, agrega al menos un producto al combo.');
      return;
    }

    const invalidDetail = comboDetalles.some(det => !det.producto_id || !det.cantidad || det.cantidad <= 0);
    if (invalidDetail) {
      alert('Por favor, completa todos los campos de los productos incluidos.');
      return;
    }

    const payload = {
      nombre: formData.nombre,
      descripcion: formData.descripcion,
      precio_venta: parseFloat(formData.precio_venta) || 0,
      estado: formData.estado,
      imagen_url: formData.imagen_url
    };

    try {
      if (selectedCombo) {
        await updateCombo(selectedCombo.id, payload, comboDetalles);
      } else {
        await createCombo(payload, comboDetalles);
      }
      handleCloseModal();
      loadData();
    } catch (error) {
      console.error('Error guardando combo:', error);
      alert('No se pudo guardar el combo. Verifica la conexión o los datos.');
    }
  };

  // Delete Combo
  const handleDeleteCombo = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este combo?')) {
      try {
        await deleteCombo(id);
        loadData();
      } catch (error) {
        console.error('Error eliminando combo:', error);
        alert('No se pudo eliminar el combo.');
      }
    }
  };

  // Live calculations for current form
  const getFormCalculations = () => {
    let cost = 0;
    comboDetalles.forEach(det => {
      const prod = productos.find(p => p.id === det.producto_id);
      if (prod) {
        cost += (prod.precio_costo || 0) * (det.cantidad || 0);
      }
    });

    const sellPrice = parseFloat(formData.precio_venta) || 0;
    const profit = sellPrice - cost;
    const margin = sellPrice > 0 ? (profit / sellPrice) * 100 : 0;

    return { cost, profit, margin };
  };

  const formCalculations = getFormCalculations();

  // Search filter
  const filteredCombos = combos.filter(c =>
    c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.descripcion && c.descripcion.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Gestión de Combos</h1>
        <button className="btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={18} />
          Nuevo Combo
        </button>
      </div>

      <div className="table-container">
        {/* Search */}
        <div style={{ padding: '1.5rem', display: 'flex', gap: '1rem', borderBottom: '1px solid var(--admin-border)' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Buscar combo por nombre..." 
              style={{ paddingLeft: '2.5rem' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: '80px' }}>Imagen</th>
                <th>Nombre del Combo</th>
                <th>Productos Incluidos</th>
                <th>Costo Total</th>
                <th>Precio Venta</th>
                <th>Ganancia</th>
                <th>Margen</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '3rem' }}>Cargando combos...</td>
                </tr>
              ) : filteredCombos.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron combos.
                  </td>
                </tr>
              ) : (
                filteredCombos.map(c => {
                  // Calculate cost
                  let comboCost = 0;
                  (c.combo_detalles || []).forEach(det => {
                    const cost = det.producto?.precio_costo || 0;
                    comboCost += cost * det.cantidad;
                  });

                  const comboProfit = c.precio_venta - comboCost;
                  const comboMargin = c.precio_venta > 0 ? (comboProfit / c.precio_venta) * 100 : 0;

                  return (
                    <tr key={c.id}>
                      <td>
                        {c.imagen_url ? (
                          <img src={c.imagen_url} alt={c.nombre} style={{ width: '45px', height: '45px', objectFit: 'cover', borderRadius: '0.25rem' }} />
                        ) : (
                          <div style={{ width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--admin-bg-light)', borderRadius: '0.25rem', color: 'var(--admin-text-muted)' }}>
                            <ImageIcon size={18} />
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.nombre}</div>
                        {c.descripcion && <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>{c.descripcion}</div>}
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem' }}>
                          {(c.combo_detalles || []).map((det, idx) => (
                            <div key={idx}>
                              • {det.producto?.nombre || 'Producto no encontrado'} (x{det.cantidad})
                            </div>
                          ))}
                        </div>
                      </td>
                      <td>${comboCost.toFixed(2)}</td>
                      <td style={{ fontWeight: 600, color: 'var(--admin-primary)' }}>${Number(c.precio_venta).toFixed(2)}</td>
                      <td style={{ color: comboProfit >= 0 ? '#10B981' : '#EF4444' }}>${comboProfit.toFixed(2)}</td>
                      <td style={{ fontWeight: 500 }}>{comboMargin.toFixed(0)}%</td>
                      <td>
                        <span className={`status-badge status-${c.estado}`}>
                          {c.estado === 'activo' ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                          <button className="btn-icon" onClick={() => handleOpenModal(c)} title="Editar">
                            <Edit2 size={18} />
                          </button>
                          <button className="btn-icon delete" onClick={() => handleDeleteCombo(c.id)} title="Eliminar">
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

      {/* Form Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) handleCloseModal(); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '750px' }}>
            <div className="modal-header">
              <h3>{selectedCombo ? 'Editar Combo' : 'Nuevo Combo'}</h3>
              <button className="modal-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCombo}>
              <div className="modal-body form-grid">
                
                <div className="form-group full-width">
                  <label className="form-label">Nombre del Combo</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    name="nombre" 
                    value={formData.nombre} 
                    onChange={handleInputChange} 
                    required 
                    placeholder="ej: Combo Fiesta" 
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Descripción</label>
                  <textarea 
                    className="form-textarea" 
                    name="descripcion" 
                    value={formData.descripcion} 
                    onChange={handleInputChange} 
                    placeholder="Detalles sobre el combo..."
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Precio de Venta ($)</label>
                  <input 
                    type="text" 
                    inputMode="decimal"
                    placeholder="0.00" 
                    className="form-input" 
                    name="precio_venta" 
                    value={formData.precio_venta} 
                    onChange={handleInputChange} 
                    required 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Estado</label>
                  <select 
                    className="form-select" 
                    name="estado" 
                    value={formData.estado} 
                    onChange={handleInputChange}
                  >
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>

                {/* Live Margin Calculation Cards */}
                <div className="form-group full-width" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', margin: '0.5rem 0' }}>
                  <div style={{ backgroundColor: 'rgba(0,0,0,0.02)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--admin-border)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Costo Combinado</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>${formCalculations.cost.toFixed(2)}</div>
                  </div>
                  <div style={{ backgroundColor: 'rgba(0,0,0,0.02)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--admin-border)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Ganancia Estimada</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 600, color: formCalculations.profit >= 0 ? '#10B981' : '#EF4444' }}>
                      ${formCalculations.profit.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ backgroundColor: 'rgba(0,0,0,0.02)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--admin-border)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Margen de Utilidad</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>{formCalculations.margin.toFixed(0)}%</div>
                  </div>
                </div>

                {/* Combo Image */}
                <div className="form-group full-width">
                  <label className="form-label">Imagen del Combo</label>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload} 
                      className="form-input" 
                      disabled={isUploading}
                    />
                    {isUploading && <span style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>Subiendo...</span>}
                  </div>
                  {formData.imagen_url && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <img 
                        src={formData.imagen_url} 
                        alt="Preview" 
                        style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '0.5rem', border: '1px solid var(--admin-border)' }} 
                      />
                    </div>
                  )}
                </div>

                {/* Product Selection Section */}
                <div className="form-group full-width" style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '1.25rem', marginTop: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h4 style={{ margin: 0 }}>Productos Incluidos en el Combo</h4>
                    <button 
                      type="button" 
                      className="btn-primary" 
                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem', height: 'auto' }}
                      onClick={handleAddProduct}
                    >
                      + Agregar Producto
                    </button>
                  </div>

                  {comboDetalles.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)', textAlign: 'center', padding: '1rem' }}>
                      No se han agregado productos a este combo todavía.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {comboDetalles.map((det, idx) => {
                        const selectedProd = productos.find(p => p.id === det.producto_id);
                        return (
                          <div key={idx} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                            <div style={{ flex: 3 }}>
                              <select 
                                className="form-select"
                                value={det.producto_id}
                                onChange={(e) => handleDetailChange(idx, 'producto_id', e.target.value)}
                                required
                              >
                                <option value="">Seleccione un producto...</option>
                                {productos.map(p => (
                                  <option key={p.id} value={p.id}>
                                    {p.nombre} (Stock: {p.stock} | Costo: ${Number(p.precio_costo).toFixed(2)})
                                  </option>
                                ))}
                              </select>
                            </div>
                            
                            <div style={{ flex: 1 }}>
                              <input 
                                type="text"
                                inputMode="decimal"
                                placeholder="Cant"
                                className="form-input"
                                value={det.cantidad}
                                onChange={(e) => handleDetailChange(idx, 'cantidad', e.target.value)}
                                required
                              />
                            </div>

                            <div style={{ width: '80px', fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>
                              Subtotal: ${selectedProd ? ((selectedProd.precio_costo || 0) * (det.cantidad || 0)).toFixed(2) : '0.00'}
                            </div>

                            <button 
                              type="button" 
                              className="btn-icon delete" 
                              onClick={() => handleRemoveProduct(idx)}
                            >
                              <X size={16} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={handleCloseModal}>Cancelar</button>
                <button type="submit" className="btn-primary">
                  <Save size={18} />
                  Guardar Combo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CombosPage;

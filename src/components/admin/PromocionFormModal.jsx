import React, { useState, useEffect } from 'react';
import { X, Save, Search, Check } from 'lucide-react';
import { fetchProductos } from '../../services/supabaseProducts';

const PromocionFormModal = ({ isOpen, onClose, onSave, promocion = null }) => {
  const [productos, setProductos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState([]);

  const [formData, setFormData] = useState({
    nombre: '',
    tipo: 'porcentaje',
    fecha_inicio: '',
    fecha_fin: '',
    activo: true,
    // Detalles variables
    valor: 0,
    lleva: 2,
    paga: 1,
    predefinido: '2x1' // 2x1, 3x2, custom
  });

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const prods = await fetchProductos();
        setProductos(prods || []);
      } catch (err) {
        console.error('Error loading products for promo:', err);
      }
    };
    if (isOpen) {
      loadProducts();
    }
  }, [isOpen]);

  useEffect(() => {
    if (promocion) {
      const pType = promocion.tipo;
      const details = promocion.detalles || {};
      setSelectedProductIds(details.producto_ids || []);

      let predef = 'custom';
      if (pType === 'lleva_x_paga_y') {
        if (details.lleva === 2 && details.paga === 1) predef = '2x1';
        else if (details.lleva === 3 && details.paga === 2) predef = '3x2';
      }

      setFormData({
        nombre: promocion.nombre || '',
        tipo: pType || 'porcentaje',
        fecha_inicio: promocion.fecha_inicio || '',
        fecha_fin: promocion.fecha_fin || '',
        activo: promocion.activo !== undefined ? promocion.activo : true,
        valor: details.valor || 0,
        lleva: details.lleva || 2,
        paga: details.paga || 1,
        predefinido: predef
      });
    } else {
      setSelectedProductIds([]);
      setFormData({
        nombre: '',
        tipo: 'porcentaje',
        fecha_inicio: new Date().toISOString().split('T')[0],
        fecha_fin: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        activo: true,
        valor: 0,
        lleva: 2,
        paga: 1,
        predefinido: '2x1'
      });
    }
  }, [promocion, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => {
      const updated = {
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      };
      
      // Ajustar lleva/paga si selecciona un predefinido
      if (name === 'predefinido') {
        if (value === '2x1') {
          updated.lleva = 2;
          updated.paga = 1;
        } else if (value === '3x2') {
          updated.lleva = 3;
          updated.paga = 2;
        }
      }
      return updated;
    });
  };

  const toggleProduct = (id) => {
    setSelectedProductIds(prev => 
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedProductIds.length === filteredProducts.length) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(filteredProducts.map(p => p.id));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const detalles = {
      producto_ids: selectedProductIds
    };

    if (formData.tipo === 'porcentaje' || formData.tipo === 'monto') {
      detalles.valor = parseFloat(formData.valor) || 0;
    } else if (formData.tipo === 'lleva_x_paga_y') {
      detalles.lleva = parseInt(formData.lleva) || 2;
      detalles.paga = parseInt(formData.paga) || 1;
    }

    const payload = {
      nombre: formData.nombre,
      tipo: formData.tipo,
      fecha_inicio: formData.fecha_inicio,
      fecha_fin: formData.fecha_fin,
      activo: formData.activo,
      detalles
    };

    onSave(payload);
  };

  const filteredProducts = productos.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.codigo && p.codigo.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: '750px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{promocion ? 'Editar Promoción' : 'Nueva Promoción'}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body form-grid">
            
            <div className="form-group full-width">
              <label className="form-label">Nombre de la Promoción</label>
              <input 
                type="text" 
                className="form-input" 
                name="nombre" 
                value={formData.nombre} 
                onChange={handleChange} 
                required 
                placeholder="EJ: Promo 2x1 Bebidas Gasificadas" 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Tipo de Promoción</label>
              <select className="form-select" name="tipo" value={formData.tipo} onChange={handleChange}>
                <option value="porcentaje">Descuento Porcentual (%)</option>
                <option value="monto">Descuento de Monto Fijo ($)</option>
                <option value="lleva_x_paga_y">Lleva X y Paga Y (2x1, 3x2, etc.)</option>
              </select>
            </div>

            <div className="form-group">
              {formData.tipo === 'porcentaje' && (
                <>
                  <label className="form-label">Porcentaje de Descuento (%)</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="100" 
                    className="form-input" 
                    name="valor" 
                    value={formData.valor} 
                    onChange={handleChange} 
                    required 
                  />
                </>
              )}

              {formData.tipo === 'monto' && (
                <>
                  <label className="form-label">Monto de Descuento ($)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0.01" 
                    className="form-input" 
                    name="valor" 
                    value={formData.valor} 
                    onChange={handleChange} 
                    required 
                  />
                </>
              )}

              {formData.tipo === 'lleva_x_paga_y' && (
                <>
                  <label className="form-label">Plantilla / Tipo</label>
                  <select className="form-select" name="predefinido" value={formData.predefinido} onChange={handleChange}>
                    <option value="2x1">2x1 (Lleva 2, Paga 1)</option>
                    <option value="3x2">Compra 2 lleva 3 (Lleva 3, Paga 2)</option>
                    <option value="custom">Personalizado</option>
                  </select>
                </>
              )}
            </div>

            {formData.tipo === 'lleva_x_paga_y' && formData.predefinido === 'custom' && (
              <>
                <div className="form-group">
                  <label className="form-label">Lleva (Cantidad total)</label>
                  <input 
                    type="number" 
                    min="2" 
                    className="form-input" 
                    name="lleva" 
                    value={formData.lleva} 
                    onChange={handleChange} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Paga (Cantidad a cobrar)</label>
                  <input 
                    type="number" 
                    min="1" 
                    className="form-input" 
                    name="paga" 
                    value={formData.paga} 
                    onChange={handleChange} 
                    required 
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Fecha de Inicio</label>
              <input 
                type="date" 
                className="form-input" 
                name="fecha_inicio" 
                value={formData.fecha_inicio} 
                onChange={handleChange} 
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Fecha de Fin</label>
              <input 
                type="date" 
                className="form-input" 
                name="fecha_fin" 
                value={formData.fecha_fin} 
                onChange={handleChange} 
                required 
              />
            </div>

            <div className="form-group full-width" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' }}>
              <input 
                type="checkbox" 
                id="activo" 
                name="activo" 
                checked={formData.activo} 
                onChange={handleChange} 
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <label htmlFor="activo" style={{ fontWeight: 500, cursor: 'pointer' }}>Promoción Activa</label>
            </div>

            {/* SELECCIÓN DE PRODUCTOS */}
            <div className="form-group full-width" style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '1.2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label className="form-label" style={{ margin: 0 }}>Productos que aplican ({selectedProductIds.length} seleccionados):</label>
                <button type="button" className="btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={handleSelectAll}>
                  {selectedProductIds.length === filteredProducts.length ? 'Deseleccionar todos' : 'Seleccionar todos los de la búsqueda'}
                </button>
              </div>

              <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
                <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Buscar producto por nombre o código..." 
                  style={{ paddingLeft: '2.2rem', fontSize: '0.85rem' }}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div style={{ 
                maxHeight: '200px', 
                overflowY: 'auto', 
                border: '1px solid var(--admin-border)', 
                borderRadius: '0.5rem',
                backgroundColor: 'white'
              }}>
                {filteredProducts.length === 0 ? (
                  <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: '0.85rem' }}>
                    No se encontraron productos.
                  </div>
                ) : (
                  filteredProducts.map(p => {
                    const isSelected = selectedProductIds.includes(p.id);
                    return (
                      <div 
                        key={p.id} 
                        onClick={() => toggleProduct(p.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.6rem 1rem',
                          borderBottom: '1px solid var(--admin-border)',
                          cursor: 'pointer',
                          backgroundColor: isSelected ? '#F0FDF4' : 'transparent',
                          transition: 'background-color 0.2s'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 500, fontSize: '0.85rem' }}>{p.nombre}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Código: {p.codigo || '-'} | Precio: ${Number(p.precio_venta).toFixed(2)}</div>
                        </div>
                        {isSelected && <Check size={18} color="var(--admin-success)" />}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-primary">
              <Save size={18} />
              Guardar Promoción
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PromocionFormModal;

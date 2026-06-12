import React, { useState, useEffect } from 'react';
import { X, Save, ArrowDownRight, ArrowUpRight, RefreshCw } from 'lucide-react';

const InventoryMovementModal = ({ isOpen, onClose, onSave, product }) => {
  const [formData, setFormData] = useState({
    tipo: 'entrada',
    cantidad: '',
    motivo: ''
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        tipo: 'entrada',
        cantidad: '',
        motivo: ''
      });
    }
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'number' ? parseFloat(value) || '' : value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.cantidad || formData.cantidad <= 0) {
      alert("La cantidad debe ser mayor a 0");
      return;
    }
    
    onSave({
      producto_id: product.id,
      tipo: formData.tipo,
      cantidad: parseFloat(formData.cantidad),
      motivo: formData.motivo
    });
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
        <div className="modal-header">
          <h3>Registrar Movimiento de Inventario</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body form-group">
            
            <div style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: 'var(--admin-bg)', borderRadius: '0.5rem' }}>
              <div style={{ fontSize: '0.875rem', color: 'var(--admin-text-muted)', marginBottom: '0.25rem' }}>Producto Seleccionado:</div>
              <div style={{ fontWeight: '600', fontSize: '1.1rem' }}>{product.nombre}</div>
              <div style={{ fontSize: '0.875rem', marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                <span>Código: {product.codigo || '-'}</span>
                <span style={{ fontWeight: '600', color: 'var(--admin-primary)' }}>Stock Actual: {product.stock}</span>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">Tipo de Movimiento</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, tipo: 'entrada'})}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '0.5rem',
                    border: `1px solid ${formData.tipo === 'entrada' ? 'var(--admin-success)' : 'var(--admin-border)'}`,
                    backgroundColor: formData.tipo === 'entrada' ? '#D1FAE5' : 'white',
                    color: formData.tipo === 'entrada' ? '#065F46' : 'var(--admin-text)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontWeight: 500
                  }}
                >
                  <ArrowDownRight size={20} />
                  Entrada
                </button>
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, tipo: 'salida'})}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '0.5rem',
                    border: `1px solid ${formData.tipo === 'salida' ? 'var(--admin-danger)' : 'var(--admin-border)'}`,
                    backgroundColor: formData.tipo === 'salida' ? '#FEE2E2' : 'white',
                    color: formData.tipo === 'salida' ? '#991B1B' : 'var(--admin-text)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontWeight: 500
                  }}
                >
                  <ArrowUpRight size={20} />
                  Salida
                </button>
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, tipo: 'ajuste'})}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '0.5rem',
                    border: `1px solid ${formData.tipo === 'ajuste' ? 'var(--admin-primary)' : 'var(--admin-border)'}`,
                    backgroundColor: formData.tipo === 'ajuste' ? '#E0E7FF' : 'white',
                    color: formData.tipo === 'ajuste' ? '#3730A3' : 'var(--admin-text)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontWeight: 500
                  }}
                >
                  <RefreshCw size={20} />
                  Ajuste (+/-)
                </button>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">
                {formData.tipo === 'ajuste' ? 'Cantidad a Ajustar (usar negativo para restar)' : 'Cantidad'}
              </label>
              <input 
                type="number" 
                step="0.01" 
                className="form-input" 
                name="cantidad" 
                value={formData.cantidad} 
                onChange={handleChange} 
                required 
                placeholder="Ej: 10" 
                style={{ fontSize: '1.25rem', padding: '0.75rem' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Motivo u Observación</label>
              <input 
                type="text" 
                className="form-input" 
                name="motivo" 
                value={formData.motivo} 
                onChange={handleChange} 
                required 
                placeholder="Ej: Compra a proveedor, Daño, etc." 
              />
            </div>

          </div>
          
          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-primary">
              <Save size={18} />
              Confirmar Movimiento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default InventoryMovementModal;

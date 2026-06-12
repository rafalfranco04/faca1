import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';

const ProveedorFormModal = ({ isOpen, onClose, onSave, proveedor = null }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    telefono: '',
    correo: '',
    direccion: '',
    contacto: '',
    estado: 'activo'
  });

  useEffect(() => {
    if (proveedor) {
      setFormData({
        nombre: proveedor.nombre || '',
        telefono: proveedor.telefono || '',
        correo: proveedor.correo || '',
        direccion: proveedor.direccion || '',
        contacto: proveedor.contacto || '',
        estado: proveedor.estado || 'activo'
      });
    } else {
      setFormData({
        nombre: '',
        telefono: '',
        correo: '',
        direccion: '',
        contacto: '',
        estado: 'activo'
      });
    }
  }, [proveedor, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{proveedor ? 'Editar Proveedor' : 'Nuevo Proveedor'}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body form-grid">
            
            <div className="form-group full-width">
              <label className="form-label">Nombre del Proveedor</label>
              <input 
                type="text" 
                className="form-input" 
                name="nombre" 
                value={formData.nombre} 
                onChange={handleChange} 
                required 
                placeholder="EJ: Distribuidora Central S.A." 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Contacto (Representante)</label>
              <input 
                type="text" 
                className="form-input" 
                name="contacto" 
                value={formData.contacto} 
                onChange={handleChange} 
                placeholder="Nombre del contacto" 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Teléfono</label>
              <input 
                type="text" 
                className="form-input" 
                name="telefono" 
                value={formData.telefono} 
                onChange={handleChange} 
                placeholder="+1 234 567 890" 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Correo Electrónico</label>
              <input 
                type="email" 
                className="form-input" 
                name="correo" 
                value={formData.correo} 
                onChange={handleChange} 
                placeholder="contacto@proveedor.com" 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Estado</label>
              <select className="form-select" name="estado" value={formData.estado} onChange={handleChange}>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label className="form-label">Dirección</label>
              <textarea 
                className="form-textarea" 
                name="direccion" 
                value={formData.direccion} 
                onChange={handleChange} 
                placeholder="Av. Principal #123, Ciudad..."
              ></textarea>
            </div>

          </div>
          
          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-primary">
              <Save size={18} />
              Guardar Proveedor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProveedorFormModal;

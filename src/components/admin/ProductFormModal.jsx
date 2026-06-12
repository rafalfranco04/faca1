import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { uploadProductImage } from '../../services/supabaseProducts';

const ProductFormModal = ({ isOpen, onClose, onSave, product = null, categorias = [], proveedores = [] }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState({
    codigo: '',
    codigo_barras: '',
    nombre: '',
    descripcion: '',
    categoria_id: '',
    proveedor_id: '',
    precio_costo: '',
    precio_venta: '',
    impuesto: '0',
    stock: '',
    stock_minimo: '',
    estado: 'activo',
    imagen_url: '',
    vende_presentaciones: false,
    presentaciones: [],
    requiere_envase: false,
    precio_envase_unidad: '0.10',
    precio_envase_caja: '3.00',
    controla_inventario: true
  });

  useEffect(() => {
    if (product) {
      setFormData({
        ...product,
        categoria_id: product.categoria_id || '',
        proveedor_id: product.proveedor_id || '',
        precio_costo: product.precio_costo !== undefined && product.precio_costo !== null ? String(product.precio_costo) : '',
        precio_venta: product.precio_venta !== undefined && product.precio_venta !== null ? String(product.precio_venta) : '',
        impuesto: product.impuesto !== undefined && product.impuesto !== null ? String(product.impuesto) : '0',
        stock: product.stock !== undefined && product.stock !== null ? String(product.stock) : '',
        stock_minimo: product.stock_minimo !== undefined && product.stock_minimo !== null ? String(product.stock_minimo) : '',
        imagen_url: product.imagen_url || '',
        vende_presentaciones: product.vende_presentaciones || false,
        presentaciones: product.presentaciones || [],
        requiere_envase: product.requiere_envase || false,
        precio_envase_unidad: product.precio_envase_unidad !== undefined && product.precio_envase_unidad !== null ? String(product.precio_envase_unidad) : '0.10',
        precio_envase_caja: product.precio_envase_caja !== undefined && product.precio_envase_caja !== null ? String(product.precio_envase_caja) : '3.00',
        controla_inventario: product.controla_inventario !== false
      });
    } else {
      setFormData({
        codigo: '',
        codigo_barras: '',
        nombre: '',
        descripcion: '',
        categoria_id: '',
        proveedor_id: '',
        precio_costo: '',
        precio_venta: '',
        impuesto: '0',
        stock: '',
        stock_minimo: '',
        estado: 'activo',
        imagen_url: '',
        vende_presentaciones: false,
        presentaciones: [],
        requiere_envase: false,
        precio_envase_unidad: '0.10',
        precio_envase_caja: '3.00',
        controla_inventario: true
      });
    }
  }, [product, isOpen]);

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

    // 1. Validaciones
    if (!formData.nombre || formData.nombre.trim() === '') {
      alert('Por favor, ingrese el nombre del producto.');
      return;
    }

    const costVal = parseFloat(formData.precio_costo);
    if (isNaN(costVal) || costVal < 0) {
      alert('Por favor, ingrese un costo válido (mayor o igual a 0).');
      return;
    }

    const priceVal = parseFloat(formData.precio_venta);
    if (isNaN(priceVal) || priceVal <= 0) {
      alert('Por favor, ingrese un precio de venta válido (mayor a 0).');
      return;
    }

    if (!formData.categoria_id || formData.categoria_id === '') {
      alert('Por favor, seleccione una categoría.');
      return;
    }

    if (!formData.proveedor_id || formData.proveedor_id === '') {
      alert('Por favor, seleccione un proveedor principal.');
      return;
    }

    // 2. Limpieza del payload para excluir columnas de joins de Supabase
    const cleanedPayload = {
      codigo: formData.codigo || null,
      codigo_barras: formData.codigo_barras || null,
      nombre: formData.nombre.trim(),
      descripcion: formData.descripcion || null,
      categoria_id: formData.categoria_id === '' ? null : formData.categoria_id,
      proveedor_id: formData.proveedor_id === '' ? null : formData.proveedor_id,
      precio_costo: costVal,
      precio_venta: priceVal,
      impuesto: parseFloat(formData.impuesto) || 0,
      stock: parseFloat(formData.stock) || 0,
      stock_minimo: parseFloat(formData.stock_minimo) || 0,
      estado: formData.estado || 'activo',
      imagen_url: formData.imagen_url || null,
      vende_presentaciones: !!formData.vende_presentaciones,
      presentaciones: (formData.presentaciones || []).map(pres => ({
        nombre: pres.nombre,
        cantidad: parseFloat(pres.cantidad) || 0,
        precio: parseFloat(pres.precio) || 0
      })),
      requiere_envase: !!formData.requiere_envase,
      precio_envase_unidad: parseFloat(formData.precio_envase_unidad) || 0,
      precio_envase_caja: parseFloat(formData.precio_envase_caja) || 0,
      controla_inventario: !!formData.controla_inventario
    };

    onSave(cleanedPayload);
  };

  const precioVenta = parseFloat(formData.precio_venta) || 0;
  const impuestoPorcentaje = parseFloat(formData.impuesto) || 0;
  const precioBase = precioVenta / (1 + (impuestoPorcentaje / 100));
  const montoImpuesto = precioVenta - precioBase;

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{product ? 'Editar Producto' : 'Nuevo Producto'}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body form-grid">
            
            <div className="form-group">
              <label className="form-label">Código</label>
              <input type="text" className="form-input" name="codigo" value={formData.codigo} onChange={handleChange} required placeholder="EJ: P-001" />
            </div>

            <div className="form-group">
              <label className="form-label">Código de Barras</label>
              <input type="text" className="form-input" name="codigo_barras" value={formData.codigo_barras} onChange={handleChange} placeholder="Escanea el código" />
            </div>

            <div className="form-group full-width">
              <label className="form-label">Nombre del Producto</label>
              <input type="text" className="form-input" name="nombre" value={formData.nombre} onChange={handleChange} required placeholder="Nombre completo" />
            </div>

            <div className="form-group full-width">
              <label className="form-label">Descripción</label>
              <textarea className="form-textarea" name="descripcion" value={formData.descripcion} onChange={handleChange} placeholder="Detalles adicionales..."></textarea>
            </div>

            <div className="form-group">
              <label className="form-label">Categoría</label>
              <select className="form-select" name="categoria_id" value={formData.categoria_id} onChange={handleChange}>
                <option value="">Seleccione...</option>
                {categorias.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.nombre}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Proveedor Principal</label>
              <select className="form-select" name="proveedor_id" value={formData.proveedor_id} onChange={handleChange}>
                <option value="">Seleccione...</option>
                {proveedores.map(prov => (
                  <option key={prov.id} value={prov.id}>{prov.nombre}</option>
                ))}
              </select>
            </div>



             <div className="form-group">
              <label className="form-label">Costo ($)</label>
              <input type="text" inputMode="decimal" placeholder="0.00" className="form-input" name="precio_costo" value={formData.precio_costo} onChange={handleChange} required />
            </div>

             <div className="form-group">
              <label className="form-label">Precio de Venta ($)</label>
              <input type="text" inputMode="decimal" placeholder="0.00" className="form-input" name="precio_venta" value={formData.precio_venta} onChange={handleChange} required />
              {precioVenta > 0 && (
                <div style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginTop: '0.25rem' }}>
                  Base: ${precioBase.toFixed(2)} | Impuesto ({impuestoPorcentaje}%): ${montoImpuesto.toFixed(2)}
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Impuesto (%)</label>
              <select className="form-select" name="impuesto" value={formData.impuesto} onChange={handleChange}>
                <option value="0">Exento (0%)</option>
                <option value="7">ITBMS (7%)</option>
                <option value="10">ITBMS (10%)</option>
                <option value="15">ITBMS (15%)</option>
              </select>
            </div>

            <div className="form-group full-width" style={{ borderBottom: '1px solid var(--admin-border)', paddingBottom: '1rem', marginBottom: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  name="controla_inventario" 
                  checked={formData.controla_inventario} 
                  onChange={(e) => setFormData(prev => ({ ...prev, controla_inventario: e.target.checked }))} 
                />
                ¿Llevar control de inventario para este producto?
              </label>
            </div>

            {formData.controla_inventario && (
              <>
                <div className="form-group">
                  <label className="form-label">Stock Actual</label>
                  <input type="text" inputMode="decimal" placeholder="0" className="form-input" name="stock" value={formData.stock} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label className="form-label">Stock Mínimo</label>
                  <input type="text" inputMode="decimal" placeholder="0" className="form-input" name="stock_minimo" value={formData.stock_minimo} onChange={handleChange} />
                </div>
              </>
            )}

            <div className="form-group full-width">
              <label className="form-label">Estado</label>
              <select className="form-select" name="estado" value={formData.estado} onChange={handleChange}>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label className="form-label">Imagen del Producto</label>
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

            {/* CONTROL DE ENVASES */}
            <div className="form-group full-width" style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '1rem', marginTop: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  name="requiere_envase" 
                  checked={formData.requiere_envase} 
                  onChange={(e) => setFormData(prev => ({ ...prev, requiere_envase: e.target.checked }))} 
                />
                ¿Requiere envase retornable?
              </label>
            </div>

            {formData.requiere_envase && (
              <>
                <div className="form-group">
                  <label className="form-label">Precio Envase Unidad ($)</label>
                  <input 
                    type="text" 
                    inputMode="decimal" 
                    placeholder="0.10" 
                    className="form-input" 
                    name="precio_envase_unidad" 
                    value={formData.precio_envase_unidad} 
                    onChange={handleChange} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Precio Envase Caja ($)</label>
                  <input 
                    type="text" 
                    inputMode="decimal" 
                    placeholder="3.00" 
                    className="form-input" 
                    name="precio_envase_caja" 
                    value={formData.precio_envase_caja} 
                    onChange={handleChange} 
                    required 
                  />
                </div>
              </>
            )}

            <div className="form-group full-width" style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '1rem', marginTop: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  name="vende_presentaciones" 
                  checked={formData.vende_presentaciones} 
                  onChange={(e) => setFormData(prev => ({ ...prev, vende_presentaciones: e.target.checked }))} 
                />
                ¿Se vende en múltiples presentaciones?
              </label>
            </div>

            {formData.vende_presentaciones && (
              <div className="form-group full-width" style={{ backgroundColor: 'rgba(0,0,0,0.02)', padding: '1.25rem', borderRadius: '0.5rem', border: '1px dashed var(--admin-border)' }}>
                <h4 style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Configuración de Presentaciones</span>
                  <button 
                    type="button" 
                    className="btn-primary" 
                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem', height: 'auto' }}
                    onClick={() => {
                      const newPresentacion = { nombre: '', cantidad: '1', precio: '' };
                      setFormData(prev => ({
                        ...prev,
                        presentaciones: [...(prev.presentaciones || []), newPresentacion]
                      }));
                    }}
                  >
                    + Agregar Presentación
                  </button>
                </h4>
                
                {(formData.presentaciones || []).length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>No hay presentaciones configuradas. Agrega al menos una (ej: Unidad, Caja, Six Pack).</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {(formData.presentaciones || []).map((pres, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                        <div style={{ flex: 2 }}>
                          <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Nombre</label>
                          <input 
                            type="text" 
                            placeholder="ej: Six Pack" 
                            className="form-input" 
                            value={pres.nombre}
                            onChange={(e) => {
                              const updated = [...formData.presentaciones];
                              updated[idx].nombre = e.target.value;
                              setFormData(prev => ({ ...prev, presentaciones: updated }));
                            }}
                            required
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Equivalencia (Uds)</label>
                          <input 
                            type="text" 
                            inputMode="decimal"
                            placeholder="ej: 6" 
                            className="form-input" 
                            value={pres.cantidad}
                            onChange={(e) => {
                              const updated = [...formData.presentaciones];
                              updated[idx].cantidad = e.target.value;
                              setFormData(prev => ({ ...prev, presentaciones: updated }));
                            }}
                            required
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Precio de Venta ($)</label>
                          <input 
                            type="text" 
                            inputMode="decimal"
                            placeholder="ej: 5.50" 
                            className="form-input" 
                            value={pres.precio}
                            onChange={(e) => {
                              const updated = [...formData.presentaciones];
                              updated[idx].precio = e.target.value;
                              setFormData(prev => ({ ...prev, presentaciones: updated }));
                            }}
                            required
                          />
                        </div>
                        <button 
                          type="button" 
                          className="btn-icon delete" 
                          style={{ marginTop: '1.25rem' }}
                          onClick={() => {
                            const updated = formData.presentaciones.filter((_, i) => i !== idx);
                            setFormData(prev => ({ ...prev, presentaciones: updated }));
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
          
          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-primary">
              <Save size={18} />
              Guardar Producto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductFormModal;

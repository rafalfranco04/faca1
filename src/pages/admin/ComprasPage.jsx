import React, { useState, useEffect } from 'react';
import { Search, Calendar, Plus, Trash2, Eye, X, ClipboardList, ShoppingCart, Truck, Save } from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';

const ComprasPage = () => {
  const [compras, setCompras] = useState([]);
  const [productos, setProductos] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Create Purchase Form states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [observations, setObservations] = useState('');
  const [cart, setCart] = useState([]);
  
  // Add item inputs
  const [selectedProductId, setSelectedProductId] = useState('');
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [showProductResults, setShowProductResults] = useState(false);
  const [purchaseType, setPurchaseType] = useState('unidad');
  const [unitsPerBox, setUnitsPerBox] = useState('24');
  const [qtyBoxes, setQtyBoxes] = useState('1');
  const [pricePerBox, setPricePerBox] = useState('');
  const [qtyUnits, setQtyUnits] = useState('1');
  const [pricePerUnit, setPricePerUnit] = useState('');

  const filteredSearchProducts = productSearchQuery.trim() === ''
    ? []
    : productos.filter(p => 
        p.nombre?.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
        (p.codigo && p.codigo.toLowerCase().includes(productSearchQuery.toLowerCase())) ||
        (p.codigo_barras && p.codigo_barras.toLowerCase().includes(productSearchQuery.toLowerCase()))
      );

  const selectProduct = (prod) => {
    setSelectedProductId(prod.id);
    setProductSearchQuery(prod.nombre);
    setShowProductResults(false);
    setPurchaseType('unidad');
    const uBox = prod.unidades_por_caja || 24;
    setUnitsPerBox(String(uBox));
    setQtyBoxes('1');
    setPricePerBox(String((Number(prod.precio_costo || 0) * uBox).toFixed(2)));
    setQtyUnits('1');
    setPricePerUnit(String(prod.precio_costo || ''));
  };

  const clearSelectedProduct = () => {
    setSelectedProductId('');
    setProductSearchQuery('');
    setShowProductResults(false);
    setPurchaseType('unidad');
    setUnitsPerBox('24');
    setQtyBoxes('1');
    setPricePerBox('');
    setQtyUnits('1');
    setPricePerUnit('');
  };

  // View Details Modal states
  const [selectedCompra, setSelectedCompra] = useState(null);
  const [compraDetails, setCompraDetails] = useState([]);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  const getEmpresaId = () => {
    return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
  };

  const loadData = async () => {
    setIsLoading(true);
    const client = getSupabaseClient();
    if (!client) {
      setIsLoading(false);
      return;
    }

    try {
      const empresaId = getEmpresaId();
      const [comprasRes, prodsRes, provsRes] = await Promise.all([
        client.from('compras').select('*, proveedor:proveedores(nombre), usuario:usuarios(nombre)').eq('empresa_id', empresaId).order('fecha', { ascending: false }),
        client.from('productos').select('*').eq('empresa_id', empresaId).eq('estado', 'activo'),
        client.from('proveedores').select('*').eq('empresa_id', empresaId)
      ]);

      setCompras(comprasRes.data || []);
      setProductos(prodsRes.data || []);
      setProveedores(provsRes.data || []);
    } catch (err) {
      console.error('Error loading purchases data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddItem = () => {
    if (!selectedProductId) return;
    const prod = productos.find(p => p.id === selectedProductId);
    if (!prod) return;

    if (purchaseType === 'caja') {
      const uBox = parseFloat(unitsPerBox) || 0;
      const qBox = parseFloat(qtyBoxes) || 0;
      const pBox = parseFloat(pricePerBox) || 0;

      if (uBox <= 0) {
        alert('Las unidades por caja deben ser mayores a 0.');
        return;
      }
      if (qBox <= 0) {
        alert('La cantidad de cajas debe ser mayor a 0.');
        return;
      }
      if (pBox <= 0) {
        alert('El precio de compra por caja debe ser mayor a 0.');
        return;
      }

      const calculatedUnitCost = pBox / uBox;
      const totalUnits = qBox * uBox;
      const subtotal = qBox * pBox;

      const newItem = {
        id: crypto.randomUUID(),
        producto_id: prod.id,
        nombre: prod.nombre,
        codigo: prod.codigo,
        tipo_compra: 'caja',
        cantidad_cajas: qBox,
        cantidad_unidades: null,
        unidades_por_caja: uBox,
        precio_compra: pBox,
        unidades_ingresadas: totalUnits,
        costo_unitario: calculatedUnitCost,
        total: subtotal,
        controla_inventario: prod.controla_inventario !== false
      };

      if (cart.some(item => item.producto_id === prod.id && item.tipo_compra === 'caja' && item.unidades_por_caja === uBox)) {
        alert('Este producto con la misma configuración de caja ya está agregado. Modifique la cantidad directamente.');
        return;
      }

      setCart([...cart, newItem]);
    } else {
      const qUnits = parseFloat(qtyUnits) || 0;
      const pUnit = parseFloat(pricePerUnit) || 0;

      if (qUnits <= 0) {
        alert('La cantidad de unidades debe ser mayor a 0.');
        return;
      }
      if (pUnit <= 0) {
        alert('El precio de compra unitario debe ser mayor a 0.');
        return;
      }

      const subtotal = qUnits * pUnit;

      const newItem = {
        id: crypto.randomUUID(),
        producto_id: prod.id,
        nombre: prod.nombre,
        codigo: prod.codigo,
        tipo_compra: 'unidad',
        cantidad_cajas: null,
        cantidad_unidades: qUnits,
        unidades_por_caja: null,
        precio_compra: pUnit,
        unidades_ingresadas: qUnits,
        costo_unitario: pUnit,
        total: subtotal,
        controla_inventario: prod.controla_inventario !== false
      };

      if (cart.some(item => item.producto_id === prod.id && item.tipo_compra === 'unidad')) {
        alert('Este producto por unidad ya está agregado. Modifique la cantidad directamente.');
        return;
      }

      setCart([...cart, newItem]);
    }

    // Reset inputs
    setSelectedProductId('');
    setProductSearchQuery('');
    setPurchaseType('unidad');
    setUnitsPerBox('24');
    setQtyBoxes('1');
    setPricePerBox('');
    setQtyUnits('1');
    setPricePerUnit('');
  };

  const handleRemoveItem = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const handleSavePurchase = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Debe añadir al menos un artículo a la compra.');
      return;
    }
    if (!selectedProviderId) {
      alert('Debe seleccionar un proveedor.');
      return;
    }

    const client = getSupabaseClient();
    if (!client) return;

    try {
      const empresaId = getEmpresaId();
      const user = JSON.parse(localStorage.getItem('user_session') || '{}');
      
      const totalAmount = cart.reduce((sum, item) => sum + item.total, 0);

      // 1. Insert into compras
      const { data: purchaseData, error: purchaseErr } = await client
        .from('compras')
        .insert([{
          empresa_id: empresaId,
          proveedor_id: selectedProviderId,
          numero_factura: invoiceNumber || null,
          fecha: purchaseDate,
          observaciones: observations || null,
          usuario_id: user.id || null,
          total: totalAmount
        }])
        .select()
        .single();

      if (purchaseErr) throw purchaseErr;

      // 2. Insert into detalle_compras
      const detailsInsert = cart.map(item => ({
        compra_id: purchaseData.id,
        producto_id: item.producto_id,
        cantidad: item.unidades_ingresadas, // total units entering
        costo_unitario: item.costo_unitario, // unit cost
        tipo_compra: item.tipo_compra,
        cantidad_cajas: item.cantidad_cajas,
        cantidad_unidades: item.cantidad_unidades,
        unidades_por_caja: item.unidades_por_caja,
        precio_compra: item.precio_compra,
        unidades_ingresadas: item.unidades_ingresadas
      }));

      const { error: detailsErr } = await client.from('detalle_compras').insert(detailsInsert);
      if (detailsErr) throw detailsErr;

      // 3. Update stock and supplier/metadata for each product (prices are preserved)
      for (const item of cart) {
        const { data: dbProd } = await client.from('productos').select('stock').eq('id', item.producto_id).single();
        if (dbProd) {
          const currentStock = Number(dbProd.stock || 0);
          
          const updatePayload = {
            ultimo_costo: item.costo_unitario,
            proveedor_ultima_compra: selectedProviderId,
            fecha_ultima_compra: purchaseDate
          };

          // Only add to stock if the product tracks inventory
          if (item.controla_inventario) {
            updatePayload.stock = currentStock + item.unidades_ingresadas;
          }

          await client.from('productos').update(updatePayload).eq('id', item.producto_id);
        }
      }

      // 4. Log in auditoria
      await client.from('auditoria').insert([{
        empresa_id: empresaId,
        usuario_id: user.id || null,
        accion: 'REGISTRO COMPRA',
        modulo: 'Inventario',
        registro_afectado: purchaseData.id,
        detalle_completo: `Compra registrada de factura #${invoiceNumber || 'N/A'} por valor de B/. ${totalAmount.toFixed(2)}.`
      }]);

      alert('Compra registrada y stock actualizado correctamente.');
      setIsCreateModalOpen(false);
      setSelectedProviderId('');
      setInvoiceNumber('');
      setObservations('');
      setCart([]);
      loadData();
    } catch (err) {
      console.error('Error saving purchase:', err);
      alert('Error al guardar la compra: ' + err.message);
    }
  };

  const handleViewDetails = async (compra) => {
    setSelectedCompra(compra);
    setIsDetailsModalOpen(true);
    setIsDetailsLoading(true);

    const client = getSupabaseClient();
    if (!client) {
      setIsDetailsLoading(false);
      return;
    }

    try {
      const { data, error } = await client
        .from('detalle_compras')
        .select('*, producto:productos(nombre, codigo)')
        .eq('compra_id', compra.id);

      if (error) throw error;
      setCompraDetails(data || []);
    } catch (err) {
      console.error('Error loading purchase details:', err);
    } finally {
      setIsDetailsLoading(false);
    }
  };

  // Filter helpers
  const filteredCompras = compras.filter(c => {
    const matchesSearch = c.numero_factura?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.proveedor?.nombre?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStart = startDate ? c.fecha >= startDate : true;
    const matchesEnd = endDate ? c.fecha <= endDate : true;
    return matchesSearch && matchesStart && matchesEnd;
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Módulo de Compras</h1>
        <button className="btn-primary" onClick={() => setIsCreateModalOpen(true)}>
          <Plus size={18} />
          Registrar Compra
        </button>
      </div>

      <div className="table-container">
        {/* Filtros */}
        <div style={{ padding: '1.5rem', display: 'flex', gap: '1rem', borderBottom: '1px solid var(--admin-border)', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '250px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Buscar por factura o proveedor..." 
              style={{ paddingLeft: '2.5rem' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <Calendar size={18} color="var(--admin-text-muted)" />
            <input 
              type="date" 
              className="form-input" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span style={{ color: 'var(--admin-text-muted)' }}>a</span>
            <input 
              type="date" 
              className="form-input" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {/* Tabla */}
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Factura N°</th>
                <th>Proveedor</th>
                <th>Usuario</th>
                <th>Total</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem' }}>Cargando compras...</td>
                </tr>
              ) : filteredCompras.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron registros de compras.
                  </td>
                </tr>
              ) : (
                filteredCompras.map(c => (
                  <tr key={c.id}>
                    <td>{c.fecha}</td>
                    <td style={{ fontWeight: 600 }}>{c.numero_factura || 'N/A'}</td>
                    <td>{c.proveedor?.nombre || 'Proveedor Desconocido'}</td>
                    <td>{c.usuario?.nombre || 'Desconocido'}</td>
                    <td style={{ fontWeight: 700, color: 'var(--admin-primary)' }}>${Number(c.total).toFixed(2)}</td>
                    <td>
                      <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                        <button className="btn-icon" onClick={() => handleViewDetails(c)} title="Ver Detalle">
                          <Eye size={18} />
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

      {/* Modal: Registrar Compra */}
      {isCreateModalOpen && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="card" style={{ width: '95%', maxWidth: '750px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--admin-border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Registrar Compra / Entrada</h3>
              <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--admin-text-muted)' }} onClick={() => setIsCreateModalOpen(false)}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSavePurchase} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Proveedor</label>
                  <select
                    className="form-input"
                    value={selectedProviderId}
                    onChange={(e) => setSelectedProviderId(e.target.value)}
                    required
                    style={{ width: '100%', height: '38px' }}
                  >
                    <option value="">-- Seleccione Proveedor --</option>
                    {proveedores.map(p => (
                      <option key={p.id} value={p.id}>{p.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Número de Factura</label>
                  <input
                    type="text"
                    className="form-input"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="Factura N°"
                    style={{ width: '100%', height: '38px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Fecha</label>
                  <input
                    type="date"
                    className="form-input"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    required
                    style={{ width: '100%', height: '38px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Observaciones</label>
                <textarea
                  className="form-input"
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="Notas adicionales..."
                  style={{ width: '100%', height: '60px', padding: '0.5rem' }}
                />
              </div>

              {/* Agregar artículo */}
              <div style={{ border: '1px solid var(--admin-border)', borderRadius: '0.5rem', padding: '1rem', backgroundColor: '#F9FAFB', position: 'relative' }}>
                <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', fontWeight: 700, color: 'var(--admin-text)' }}>Añadir Producto a la Compra</h4>
                {(() => {
                  const currentSelectedProd = productos.find(p => p.id === selectedProductId);
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                        {/* Product Search */}
                        <div style={{ position: 'relative' }}>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>Producto</label>
                          {selectedProductId ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', height: '38px', padding: '0 0.5rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', backgroundColor: '#F3F4F6' }}>
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                                {currentSelectedProd?.nombre} {currentSelectedProd?.codigo_barras ? `[${currentSelectedProd.codigo_barras}]` : ''}
                              </span>
                              <button type="button" onClick={clearSelectedProduct} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--admin-danger)', fontWeight: 'bold', fontSize: '1rem' }}>×</button>
                            </div>
                          ) : (
                            <>
                              <input
                                type="text"
                                className="form-input"
                                placeholder="Buscar por nombre o código..."
                                value={productSearchQuery}
                                onChange={(e) => {
                                  setProductSearchQuery(e.target.value);
                                  setShowProductResults(true);
                                }}
                                onFocus={() => setShowProductResults(true)}
                                onBlur={() => setTimeout(() => setShowProductResults(false), 200)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    if (filteredSearchProducts.length === 1) {
                                      selectProduct(filteredSearchProducts[0]);
                                    }
                                  }
                                }}
                                style={{ width: '100%', height: '38px' }}
                              />
                              {showProductResults && productSearchQuery.trim() !== '' && (
                                <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', backgroundColor: 'white', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', zIndex: 100, maxHeight: '200px', overflowY: 'auto', marginTop: '0.25rem' }}>
                                  {filteredSearchProducts.length === 0 ? (
                                    <div style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>No se encontraron productos</div>
                                  ) : (
                                    filteredSearchProducts.map(p => (
                                      <div
                                        key={p.id}
                                        onClick={() => selectProduct(p)}
                                        style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', cursor: 'pointer', borderBottom: '1px solid #F3F4F6', transition: 'background-color 0.2s' }}
                                        onMouseEnter={(e) => e.target.style.backgroundColor = '#F9FAFB'}
                                        onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                      >
                                        <div style={{ fontWeight: 600 }}>{p.nombre}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                                          Cód: {p.codigo || '-'} | Código de Barras: {p.codigo_barras || '-'}
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>

                        {/* Purchase Type Selector */}
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>Forma de compra</label>
                          <select
                            className="form-input"
                            value={purchaseType}
                            onChange={(e) => setPurchaseType(e.target.value)}
                            style={{ width: '100%', height: '38px' }}
                            disabled={!selectedProductId}
                          >
                            <option value="unidad">Unidad</option>
                            <option value="caja">Caja</option>
                          </select>
                        </div>
                      </div>

                      {selectedProductId && (
                        <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '0.75rem', marginTop: '0.25rem' }}>
                          {purchaseType === 'caja' ? (
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
                              <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>Unidades por caja</label>
                                <input
                                  type="number"
                                  min="1"
                                  className="form-input"
                                  value={unitsPerBox}
                                  onChange={(e) => setUnitsPerBox(e.target.value)}
                                  style={{ width: '100%', height: '38px', textAlign: 'center' }}
                                />
                              </div>
                              <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>Cantidad de cajas</label>
                                <input
                                  type="number"
                                  min="1"
                                  className="form-input"
                                  value={qtyBoxes}
                                  onChange={(e) => setQtyBoxes(e.target.value)}
                                  style={{ width: '100%', height: '38px', textAlign: 'center' }}
                                />
                              </div>
                              <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>Precio compra por caja ($)</label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  className="form-input"
                                  value={pricePerBox}
                                  onChange={(e) => setPricePerBox(e.target.value)}
                                  placeholder="0.00"
                                  style={{ width: '100%', height: '38px' }}
                                />
                              </div>
                              <button type="button" className="btn-primary" onClick={handleAddItem} style={{ height: '38px', padding: '0 1.5rem' }}>
                                Agregar Artículo
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
                              <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>Cantidad unidades</label>
                                <input
                                  type="number"
                                  min="1"
                                  className="form-input"
                                  value={qtyUnits}
                                  onChange={(e) => setQtyUnits(e.target.value)}
                                  style={{ width: '100%', height: '38px', textAlign: 'center' }}
                                />
                              </div>
                              <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>Precio compra unitario ($)</label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  className="form-input"
                                  value={pricePerUnit}
                                  onChange={(e) => setPricePerUnit(e.target.value)}
                                  placeholder="0.00"
                                  style={{ width: '100%', height: '38px' }}
                                />
                              </div>
                              <button type="button" className="btn-primary" onClick={handleAddItem} style={{ height: '38px', padding: '0 1.5rem' }}>
                                Agregar Artículo
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Items Table */}
              <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                <table className="admin-table" style={{ margin: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
                    <tr style={{ backgroundColor: 'rgba(0,0,0,0.01)' }}>
                      <th>Código</th>
                      <th>Producto</th>
                      <th style={{ width: '100px', textAlign: 'center' }}>Forma Compra</th>
                      <th style={{ width: '80px', textAlign: 'center' }}>Cant.</th>
                      <th style={{ width: '90px', textAlign: 'center' }}>Uds x Caja</th>
                      <th style={{ width: '100px', textAlign: 'right' }}>Equiv. (Uds)</th>
                      <th style={{ width: '110px', textAlign: 'right' }}>Costo Compra</th>
                      <th style={{ width: '100px', textAlign: 'right' }}>Costo Unit. Real</th>
                      <th style={{ width: '100px', textAlign: 'right' }}>Subtotal</th>
                      <th style={{ width: '50px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.length === 0 ? (
                      <tr>
                        <td colSpan="10" style={{ textAlign: 'center', padding: '2rem', color: 'var(--admin-text-muted)' }}>
                          No hay productos agregados a esta compra.
                        </td>
                      </tr>
                    ) : (
                      cart.map(item => (
                        <tr key={item.id}>
                          <td>{item.codigo || '-'}</td>
                          <td style={{ fontWeight: 600 }}>{item.nombre}</td>
                          <td style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--admin-primary)', fontWeight: 600 }}>
                            {item.tipo_compra === 'caja' ? 'Caja' : 'Unidad'}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="number"
                              min="1"
                              className="form-input"
                              value={item.tipo_compra === 'caja' ? item.cantidad_cajas : item.cantidad_unidades}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                setCart(cart.map(c => {
                                  if (c.id === item.id) {
                                    if (c.tipo_compra === 'caja') {
                                      const totalUnits = val * (c.unidades_por_caja || 1);
                                      return {
                                        ...c,
                                        cantidad_cajas: val,
                                        unidades_ingresadas: totalUnits,
                                        total: val * (c.precio_compra || 0)
                                      };
                                    } else {
                                      return {
                                        ...c,
                                        cantidad_unidades: val,
                                        unidades_ingresadas: val,
                                        total: val * (c.precio_compra || 0)
                                      };
                                    }
                                  }
                                  return c;
                                }));
                              }}
                              style={{ width: '70px', height: '28px', padding: '0.2rem', textAlign: 'center' }}
                            />
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {item.tipo_compra === 'caja' ? (
                              <input
                                type="number"
                                min="1"
                                className="form-input"
                                value={item.unidades_por_caja}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  setCart(cart.map(c => {
                                    if (c.id === item.id) {
                                      const totalUnits = (c.cantidad_cajas || 0) * val;
                                      return {
                                        ...c,
                                        unidades_por_caja: val,
                                        unidades_ingresadas: totalUnits,
                                        costo_unitario: val > 0 ? (c.precio_compra || 0) / val : 0
                                      };
                                    }
                                    return c;
                                  }));
                                }}
                                style={{ width: '60px', height: '28px', padding: '0.2rem', textAlign: 'center' }}
                              />
                            ) : (
                              <span style={{ color: 'var(--admin-text-muted)' }}>-</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right', fontSize: '0.85rem' }}>
                            {item.unidades_ingresadas} ud{item.unidades_ingresadas !== 1 ? 's' : ''}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="form-input"
                              value={item.precio_compra}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                setCart(cart.map(c => {
                                  if (c.id === item.id) {
                                    if (c.tipo_compra === 'caja') {
                                      return {
                                        ...c,
                                        precio_compra: val,
                                        costo_unitario: (c.unidades_por_caja || 1) > 0 ? val / (c.unidades_por_caja || 1) : 0,
                                        total: (c.cantidad_cajas || 0) * val
                                      };
                                    } else {
                                      return {
                                        ...c,
                                        precio_compra: val,
                                        costo_unitario: val,
                                        total: (c.cantidad_unidades || 0) * val
                                      };
                                    }
                                  }
                                  return c;
                                }));
                              }}
                              style={{ width: '85px', height: '28px', padding: '0.2rem', textAlign: 'right' }}
                            />
                          </td>
                          <td style={{ textAlign: 'right', fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>
                            ${Number(item.costo_unitario).toFixed(4)}
                          </td>
                          <td style={{ fontWeight: 700, textAlign: 'right' }}>
                            ${Number(item.total).toFixed(2)}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button type="button" className="btn-icon delete" onClick={() => handleRemoveItem(item.id)} style={{ padding: '0.25rem' }}>
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Totals & Submit */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--admin-border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <div style={{ fontSize: '1.1rem' }}>
                  Total Compra: <strong style={{ color: 'var(--admin-primary)', fontSize: '1.25rem' }}>
                    ${cart.reduce((sum, item) => sum + item.total, 0).toFixed(2)}
                  </strong>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button type="button" className="btn-secondary" onClick={() => setIsCreateModalOpen(false)}>Cancelar</button>
                  <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Save size={18} />
                    Guardar Compra
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Ver Detalle de Compra */}
      {isDetailsModalOpen && selectedCompra && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="card" style={{ width: '90%', maxWidth: '750px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--admin-border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Detalle de Compra</h3>
              <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--admin-text-muted)' }} onClick={() => setIsDetailsModalOpen(false)}>
                <X size={22} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div><strong>Proveedor:</strong> {selectedCompra.proveedor?.nombre}</div>
              <div><strong>Factura N°:</strong> {selectedCompra.numero_factura || 'N/A'}</div>
              <div><strong>Fecha:</strong> {selectedCompra.fecha}</div>
              <div><strong>Usuario:</strong> {selectedCompra.usuario?.nombre}</div>
              {selectedCompra.observaciones && (
                <div style={{ gridColumn: 'span 2', marginTop: '0.25rem' }}><strong>Observaciones:</strong> {selectedCompra.observaciones}</div>
              )}
            </div>

             <div style={{ overflowX: 'auto', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
               <table className="admin-table" style={{ margin: 0 }}>
                 <thead>
                   <tr style={{ backgroundColor: 'rgba(0,0,0,0.01)' }}>
                     <th>Código</th>
                     <th>Producto</th>
                     <th style={{ width: '100px', textAlign: 'center' }}>Forma Compra</th>
                     <th style={{ width: '140px', textAlign: 'center' }}>Detalle Presentación</th>
                     <th style={{ width: '120px', textAlign: 'right' }}>Uds Ingresadas</th>
                     <th style={{ width: '110px', textAlign: 'right' }}>Costo Compra</th>
                     <th style={{ width: '110px', textAlign: 'right' }}>Costo Unit. Real</th>
                     <th style={{ width: '110px', textAlign: 'right' }}>Subtotal</th>
                   </tr>
                 </thead>
                 <tbody>
                   {isDetailsLoading ? (
                     <tr>
                       <td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>Cargando detalles...</td>
                     </tr>
                   ) : compraDetails.length === 0 ? (
                     <tr>
                       <td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>No hay detalles registrados.</td>
                     </tr>
                   ) : (
                     compraDetails.map(det => (
                       <tr key={det.id}>
                         <td>{det.producto?.codigo || '-'}</td>
                         <td style={{ fontWeight: 600 }}>{det.producto?.nombre}</td>
                         <td style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--admin-primary)', fontWeight: 600 }}>
                           {det.tipo_compra === 'caja' ? 'Caja' : 'Unidad'}
                         </td>
                         <td style={{ textAlign: 'center', fontSize: '0.85rem' }}>
                           {det.tipo_compra === 'caja' ? (
                             <span>{Number(det.cantidad_cajas).toFixed(1)} caja(s) ({det.unidades_por_caja} uds)</span>
                           ) : (
                             <span>{Number(det.cantidad_unidades).toFixed(1)} ud(s)</span>
                           )}
                         </td>
                         <td style={{ textAlign: 'right', fontWeight: 600 }}>
                           {Number(det.unidades_ingresadas).toFixed(2)}
                         </td>
                         <td style={{ textAlign: 'right' }}>
                           ${Number(det.precio_compra).toFixed(2)}
                         </td>
                         <td style={{ textAlign: 'right', color: 'var(--admin-text-muted)' }}>
                           ${Number(det.costo_unitario).toFixed(4)}
                         </td>
                         <td style={{ fontWeight: 700, textAlign: 'right' }}>
                           ${(det.tipo_compra === 'caja' ? Number(det.cantidad_cajas) * Number(det.precio_compra) : Number(det.cantidad_unidades) * Number(det.precio_compra)).toFixed(2)}
                         </td>
                       </tr>
                     ))
                   )}
                 </tbody>
               </table>
             </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--admin-border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
              <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                Total Facturado: <span style={{ color: 'var(--admin-primary)' }}>${Number(selectedCompra.total).toFixed(2)}</span>
              </div>
              <button className="btn-secondary" onClick={() => setIsDetailsModalOpen(false)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComprasPage;

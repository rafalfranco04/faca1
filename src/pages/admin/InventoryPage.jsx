import React, { useState, useEffect } from 'react';
import { Package, Search, Filter, History, Plus } from 'lucide-react';
import { fetchProductos } from '../../services/supabaseProducts';
import { fetchMovimientosInventario, registrarMovimiento } from '../../services/supabaseInventory';
import InventoryMovementModal from '../../components/admin/InventoryMovementModal';
import { formatFriendlyStock } from './ProductsPage';

const InventoryPage = () => {
  const [productos, setProductos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Historial State
  const [viewHistoryProduct, setViewHistoryProduct] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const prods = await fetchProductos();
      setProductos(prods || []);
    } catch (error) {
      console.error('Error cargando productos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenMovementModal = (product) => {
    setSelectedProduct(product);
    setIsModalOpen(true);
  };

  const handleSaveMovement = async (movimiento) => {
    try {
      await registrarMovimiento(movimiento);
      setIsModalOpen(false);
      setSelectedProduct(null);
      loadData(); // Recargamos para ver el nuevo stock
    } catch (error) {
      console.error('Error registrando movimiento:', error);
      alert('Hubo un error al guardar el movimiento. Revisa la consola para más detalles.');
    }
  };

  const handleViewHistory = async (product) => {
    if (viewHistoryProduct?.id === product.id) {
      setViewHistoryProduct(null);
      return;
    }
    setViewHistoryProduct(product);
    setIsLoadingHistory(true);
    try {
      const h = await fetchMovimientosInventario(product.id);
      setHistorial(h || []);
    } catch (error) {
      console.error('Error cargando historial:', error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const filteredProducts = productos.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.codigo && p.codigo.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Control de Inventario</h1>
      </div>

      <div className="table-container">
        {/* Controles */}
        <div style={{ padding: '1.5rem', display: 'flex', gap: '1rem', borderBottom: '1px solid var(--admin-border)' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Buscar producto..." 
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
                <th>Código</th>
                <th>Producto</th>
                <th>Stock Actual</th>
                <th>Mínimo</th>
                <th style={{ textAlign: 'right' }}>Acciones de Inventario</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '3rem' }}>Cargando inventario...</td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron productos.
                  </td>
                </tr>
              ) : (
                filteredProducts.map(p => (
                  <React.Fragment key={p.id}>
                    <tr style={{ backgroundColor: viewHistoryProduct?.id === p.id ? '#F9FAFB' : 'transparent' }}>
                      <td style={{ fontWeight: 500 }}>{p.codigo || '-'}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Package size={18} color="var(--admin-text-muted)" />
                          {p.nombre}
                        </div>
                      </td>
                      <td>
                        {p.controla_inventario === false ? (
                          <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--admin-primary)' }}>∞ (Indefinido)</span>
                        ) : (
                          <span style={{ 
                            fontSize: '1.1rem',
                            fontWeight: 700,
                            color: p.stock <= (p.stock_minimo || 0) ? 'var(--admin-danger)' : 'var(--admin-success)'
                          }}>
                            {formatFriendlyStock(p.stock, p)}
                          </span>
                        )}
                      </td>
                      <td>{p.controla_inventario === false ? '-' : (p.stock_minimo || 0)}</td>
                      <td>
                        <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                          {p.controla_inventario !== false && (
                            <button className="btn-secondary" onClick={() => handleViewHistory(p)} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                              <History size={16} style={{ marginRight: '0.4rem' }}/>
                              {viewHistoryProduct?.id === p.id ? 'Ocultar Historial' : 'Ver Historial'}
                            </button>
                          )}
                          <button 
                            className="btn-primary" 
                            onClick={(e) => { e.stopPropagation(); handleOpenMovementModal(p); }} 
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                            disabled={p.controla_inventario === false}
                            title={p.controla_inventario === false ? 'Este producto no controla inventario' : ''}
                          >
                            <Plus size={16} style={{ marginRight: '0.4rem' }}/>
                            Movimiento
                          </button>
                        </div>
                      </td>
                    </tr>
                    
                    {/* Fila desplegable del historial */}
                    {viewHistoryProduct?.id === p.id && (
                      <tr>
                        <td colSpan="5" style={{ padding: 0, backgroundColor: '#F9FAFB' }}>
                          <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--admin-border)', borderTop: '1px solid var(--admin-border)' }}>
                            <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              Historial de Movimientos: {p.nombre}
                            </h4>
                            
                            {isLoadingHistory ? (
                              <div style={{ padding: '1rem', textAlign: 'center' }}>Cargando historial...</div>
                            ) : historial.length === 0 ? (
                              <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--admin-text-muted)', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px dashed var(--admin-border)' }}>
                                No hay movimientos registrados para este producto.
                              </div>
                            ) : (
                              <table className="admin-table" style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid var(--admin-border)' }}>
                                <thead style={{ backgroundColor: '#F3F4F6' }}>
                                  <tr>
                                    <th>Fecha y Hora</th>
                                    <th>Tipo</th>
                                    <th>Cantidad</th>
                                    <th>Motivo</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {historial.map(h => (
                                    <tr key={h.id}>
                                      <td>{new Date(h.creado_en).toLocaleString()}</td>
                                      <td>
                                        <span style={{
                                          padding: '0.2rem 0.6rem',
                                          borderRadius: '1rem',
                                          fontSize: '0.75rem',
                                          fontWeight: 600,
                                          backgroundColor: h.tipo === 'entrada' ? '#D1FAE5' : h.tipo === 'salida' ? '#FEE2E2' : '#E0E7FF',
                                          color: h.tipo === 'entrada' ? '#065F46' : h.tipo === 'salida' ? '#991B1B' : '#3730A3'
                                        }}>
                                          {h.tipo.toUpperCase()}
                                        </span>
                                      </td>
                                      <td style={{ fontWeight: 600 }}>
                                        {h.tipo === 'entrada' ? '+' : h.tipo === 'salida' ? '-' : ''}{h.cantidad}
                                      </td>
                                      <td style={{ color: 'var(--admin-text-muted)' }}>{h.motivo}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InventoryMovementModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveMovement}
        product={selectedProduct}
      />
    </div>
  );
};

export default InventoryPage;

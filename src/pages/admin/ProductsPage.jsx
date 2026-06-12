import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Filter, FileSpreadsheet } from 'lucide-react';
import { fetchProductos, fetchCategorias, createProducto, updateProducto, deleteProducto, fetchHistorialComprasEmpresa } from '../../services/supabaseProducts';
import { fetchProveedores } from '../../services/supabaseProveedores';
import ProductFormModal from '../../components/admin/ProductFormModal';
import CSVImportModal from '../../components/admin/CSVImportModal';
import { getSupabaseClient } from '../../lib/supabase';

export const formatFriendlyStock = (stock, product) => {
  if (product.controla_inventario === false) {
    return '∞ (Indefinido)';
  }
  const stockNum = Number(stock || 0);
  
  // Find "Caja" or "caja" in presentations
  let unitsPerBox = null;
  if (product.vende_presentaciones && Array.isArray(product.presentaciones)) {
    const boxPres = product.presentaciones.find(pres => pres.nombre.toLowerCase() === 'caja');
    if (boxPres) {
      unitsPerBox = parseFloat(boxPres.cantidad);
    }
  }
  // Fallback to legacy units_por_caja
  if (!unitsPerBox && product.unidades_por_caja && product.unidades_por_caja > 1) {
    unitsPerBox = product.unidades_por_caja;
  }

  if (unitsPerBox && unitsPerBox > 1) {
    const boxes = Math.floor(stockNum / unitsPerBox);
    const units = stockNum % unitsPerBox;
    if (boxes > 0 && units > 0) {
      return `${boxes} ${boxes === 1 ? 'caja' : 'cajas'} y ${units} ${units === 1 ? 'unidad' : 'unidades'}`;
    } else if (boxes > 0) {
      return `${boxes} ${boxes === 1 ? 'caja' : 'cajas'}`;
    } else {
      return `${units} ${units === 1 ? 'unidad' : 'unidades'}`;
    }
  }

  return `${stockNum} ${stockNum === 1 ? 'unidad' : 'unidades'}`;
};

const ProductsPage = () => {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [selectedProductIds, setSelectedProductIds] = useState([]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [prods, cats, provs] = await Promise.all([
        fetchProductos(),
        fetchCategorias(),
        fetchProveedores()
      ]);
      
      const prodsWithPurchaseInfo = (prods || []).map(p => {
        const provUltima = (provs || []).find(prov => prov.id === p.proveedor_ultima_compra);
        return {
          ...p,
          ultimo_costo: p.ultimo_costo !== undefined && p.ultimo_costo !== null ? p.ultimo_costo : null,
          ultima_compra_fecha: p.fecha_ultima_compra || null,
          proveedor_ultima_compra_nombre: provUltima ? provUltima.nombre : '-'
        };
      });

      setProductos(prodsWithPurchaseInfo);
      setCategorias(cats || []);
      setProveedores(provs || []);
      setSelectedProductIds([]); // Limpiar selección tras cargar
    } catch (error) {
      console.error('Error cargando datos:', error);
      alert('Hubo un error cargando los productos.');
    } finally {
      setIsLoading(false);
    }
  };

  const getEmpresaId = () => {
    return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
  };

  useEffect(() => {
    loadData();

    // Configurar suscripción en tiempo real
    const url = localStorage.getItem('supabase_url');
    const key = localStorage.getItem('supabase_key');
    if (!url || !key) return;

    // Importar dinámicamente o usar singleton del proyecto
    const client = getSupabaseClient ? getSupabaseClient() : (window.supabaseClientInstance || null);
    if (!client) return;

    const empresaId = getEmpresaId();

    const channel = client
      .channel('products-admin-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'productos',
        filter: `empresa_id=eq.${empresaId}`
      }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, []);

  const handleOpenModal = (product = null) => {
    setSelectedProduct(product);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProduct(null);
  };

  const handleSaveProduct = async (formData) => {
    try {
      if (selectedProduct) {
        await updateProducto(selectedProduct.id, formData);
      } else {
        await createProducto(formData);
      }
      handleCloseModal();
      loadData(); // Recargar lista
    } catch (error) {
      console.error('Error guardando producto:', error);
      alert('No se pudo guardar el producto. Verifica la conexión o los datos.');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este producto?')) {
      try {
        await deleteProducto(id);
        loadData();
      } catch (error) {
        console.error('Error eliminando producto:', error);
        alert('No se pudo eliminar el producto.');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedProductIds.length === 0) return;
    if (window.confirm(`¿Estás seguro de que deseas eliminar los ${selectedProductIds.length} productos seleccionados?`)) {
      try {
        setIsLoading(true);
        await Promise.all(selectedProductIds.map(id => deleteProducto(id)));
        alert('Productos eliminados con éxito.');
        loadData();
      } catch (error) {
        console.error('Error en eliminación masiva:', error);
        alert('Ocurrió un error al intentar eliminar algunos productos.');
        loadData();
      }
    }
  };

  const handleSelectAllChange = (e) => {
    if (e.target.checked) {
      const allFilteredIds = filteredProducts.map(p => p.id);
      setSelectedProductIds(allFilteredIds);
    } else {
      setSelectedProductIds([]);
    }
  };

  const handleProductSelectChange = (id, checked) => {
    if (checked) {
      setSelectedProductIds(prev => [...prev, id]);
    } else {
      setSelectedProductIds(prev => prev.filter(item => item !== id));
    }
  };

  const filteredProducts = productos.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.codigo && p.codigo.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const isAllSelected = filteredProducts.length > 0 && filteredProducts.every(p => selectedProductIds.includes(p.id));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Gestión de Productos</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {selectedProductIds.length > 0 && (
            <button className="btn-primary" style={{ backgroundColor: 'var(--admin-danger)', borderColor: 'var(--admin-danger)', display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={handleBulkDelete}>
              <Trash2 size={18} />
              Borrar Seleccionados ({selectedProductIds.length})
            </button>
          )}
          <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={(e) => { e.stopPropagation(); setIsCsvModalOpen(true); }}>
            <FileSpreadsheet size={18} />
            Importar CSV
          </button>
          <button className="btn-primary" onClick={(e) => { e.stopPropagation(); handleOpenModal(); }}>
            <Plus size={18} />
            Nuevo Producto
          </button>
        </div>
      </div>

      <div className="table-container">
        {/* Controles de tabla */}
        <div style={{ padding: '1.5rem', display: 'flex', gap: '1rem', borderBottom: '1px solid var(--admin-border)' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Buscar por nombre o código..." 
              style={{ paddingLeft: '2.5rem' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={18} />
            Filtros
          </button>
        </div>

        {/* Tabla */}
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input 
                    type="checkbox" 
                    checked={isAllSelected}
                    onChange={handleSelectAllChange}
                    style={{ cursor: 'pointer' }}
                  />
                </th>
                <th>Código</th>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Proveedor Principal</th>
                <th>Stock</th>
                <th>Costo Base</th>
                <th>Último Costo</th>
                <th>Última Compra</th>
                <th>Precio Venta</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: 'center', padding: '3rem' }}>Cargando productos...</td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron productos.
                  </td>
                </tr>
              ) : (
                filteredProducts.map(p => (
                  <tr key={p.id}>
                    <td style={{ textAlign: 'center' }}>
                      <input 
                        type="checkbox" 
                        checked={selectedProductIds.includes(p.id)}
                        onChange={(e) => handleProductSelectChange(p.id, e.target.checked)}
                        style={{ cursor: 'pointer' }}
                      />
                    </td>
                    <td style={{ fontWeight: 500 }}>{p.codigo || '-'}</td>
                    <td>
                      <div>{p.nombre}</div>
                      {p.codigo_barras && <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>{p.codigo_barras}</div>}
                    </td>
                    <td>{p.categoria?.nombre || '-'}</td>
                    <td>{p.proveedor?.nombre || '-'}</td>
                    <td>
                       {p.controla_inventario === false ? (
                         <span style={{ fontWeight: 600, color: 'var(--admin-primary)' }}>∞ (Indefinido)</span>
                       ) : (
                         <span style={{ 
                           color: p.stock <= (p.stock_minimo || 0) ? '#DC2626' : 'inherit',
                           fontWeight: p.stock <= (p.stock_minimo || 0) ? 600 : 'normal'
                         }}>
                           {formatFriendlyStock(p.stock, p)}
                         </span>
                       )}
                     </td>
                    <td>${Number(p.precio_costo).toFixed(2)}</td>
                    <td style={{ fontWeight: p.ultimo_costo ? 600 : 'normal' }}>
                      {p.ultimo_costo !== null ? `$${Number(p.ultimo_costo).toFixed(2)}` : '-'}
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>
                      <div>{p.ultima_compra_fecha ? new Date(p.ultima_compra_fecha).toLocaleDateString() : '-'}</div>
                      {p.ultima_compra_fecha && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)', marginTop: '0.25rem' }}>
                          {p.proveedor_ultima_compra_nombre}
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--admin-primary)' }}>${Number(p.precio_venta).toFixed(2)}</td>
                    <td>
                      <span className={`status-badge status-${p.estado}`}>
                        {p.estado === 'activo' ? 'Activo' : 'Inactivo'}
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ProductFormModal 
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveProduct}
        product={selectedProduct}
        categorias={categorias}
        proveedores={proveedores}
      />

      <CSVImportModal 
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onImportComplete={loadData}
        productosExistentes={productos}
        categorias={categorias}
        proveedores={proveedores}
      />
    </div>
  );
};

export default ProductsPage;

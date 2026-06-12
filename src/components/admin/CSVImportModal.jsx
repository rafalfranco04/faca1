import React, { useState } from 'react';
import { X, Upload, Check, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { registrarMovimiento } from '../../services/supabaseInventory';
import { createProducto, updateProducto } from '../../services/supabaseProducts';

const CSVImportModal = ({ isOpen, onClose, onImportComplete, productosExistentes = [], categorias = [], proveedores = [] }) => {
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');
  const [parsedData, setParsedData] = useState([]);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');

  const [indefinidoCheck, setIndefinidoCheck] = useState(false);

  if (!isOpen) return null;

  const parseCSV = (text) => {
    const lines = [];
    let row = [""];
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      const next = text[i + 1];
      if (c === '"') {
        if (inQuotes && next === '"') {
          row[row.length - 1] += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        row.push('');
      } else if ((c === '\r' || c === '\n') && !inQuotes) {
        if (c === '\r' && next === '\n') {
          i++;
        }
        lines.push(row);
        row = [''];
      } else {
        row[row.length - 1] += c;
      }
    }
    if (row.length > 1 || row[0] !== '') {
      lines.push(row);
    }

    if (lines.length === 0) return [];

    // Normalizar headers (sin tildes, minúsculas)
    const rawHeaders = lines[0];
    const headers = rawHeaders.map(h => 
      h.trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, '_')
    );

    const result = [];
    for (let i = 1; i < lines.length; i++) {
      const rowData = lines[i];
      if (rowData.length === 1 && rowData[0] === '') continue;
      const obj = {};
      let hasValue = false;
      for (let j = 0; j < headers.length; j++) {
        const val = rowData[j] ? rowData[j].trim() : '';
        if (val) hasValue = true;
        obj[headers[j]] = val;
      }
      if (hasValue) result.push(obj);
    }
    return result;
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      setCsvText(text);
      try {
        const parsed = parseCSV(text);
        if (parsed.length === 0) {
          setError('El archivo CSV está vacío.');
          setParsedData([]);
        } else {
          setParsedData(parsed);
        }
      } catch (err) {
        setError('Error al procesar el archivo CSV.');
        setParsedData([]);
      }
    };
    reader.readAsText(file);
  };

  const handleTextChange = (e) => {
    const text = e.target.value;
    setCsvText(text);
    setFileName('Texto pegado');
    setError('');
    try {
      const parsed = parseCSV(text);
      setParsedData(parsed);
    } catch (err) {
      setError('Error al procesar el texto CSV.');
      setParsedData([]);
    }
  };

  const startImport = async () => {
    if (parsedData.length === 0) return;
    setIsProcessing(true);
    setProgress(0);

    let createdCount = 0;
    let updatedCount = 0;
    let errorsCount = 0;

    for (let i = 0; i < parsedData.length; i++) {
      const row = parsedData[i];
      setProgress(Math.round(((i + 1) / parsedData.length) * 100));

      const nombre = row.nombre || row.name || row.producto || row.item;
      const codigo = row.codigo || row.code;
      const codigo_barras = row.codigo_barras || row.barcode || row.cod_barras;
      const costo = parseFloat(row.costo || row.precio_costo || row.cost || 0);
      const precio_venta = parseFloat(row.precio || row.precio_venta || row.price || 0);
      const stock = parseFloat(row.stock || row.cantidad || row.qty || 0);
      const stock_minimo = parseFloat(row.stock_minimo || row.min_stock || 0);
      
      const catName = row.categoria || row.category;
      const provName = row.proveedor || row.provider || row.vendor;

      if (!nombre) {
        errorsCount++;
        continue;
      }

      // Buscar si categoría y proveedor existen, o usar id si se pasa directamente
      let categoria_id = null;
      if (catName) {
        const catObj = categorias.find(c => c.nombre.toLowerCase() === catName.toLowerCase());
        categoria_id = catObj ? catObj.id : null;
      }
      let proveedor_id = null;
      if (provName) {
        const provObj = proveedores.find(p => p.nombre.toLowerCase() === provName.toLowerCase());
        proveedor_id = provObj ? provObj.id : null;
      }

      // Buscar si el producto ya existe por código o por código de barras
      const existingProduct = productosExistentes.find(p => 
        (codigo && p.codigo === codigo) || 
        (codigo_barras && p.codigo_barras === codigo_barras)
      );

      try {
        if (existingProduct) {
          // Actualizar producto (precios, info)
          const updates = {
            nombre: nombre || existingProduct.nombre,
            precio_costo: costo !== 0 ? costo : existingProduct.precio_costo,
            precio_venta: precio_venta !== 0 ? precio_venta : existingProduct.precio_venta,
            categoria_id: categoria_id || existingProduct.categoria_id,
            proveedor_id: proveedor_id || existingProduct.proveedor_id,
            stock_minimo: stock_minimo || existingProduct.stock_minimo,
            controla_inventario: indefinidoCheck ? false : existingProduct.controla_inventario
          };

          await updateProducto(existingProduct.id, updates);

          // Ajustar inventario si el stock del CSV difiere (y controla inventario)
          const currentStock = parseFloat(existingProduct.stock || 0);
          const tracksInventory = indefinidoCheck ? false : (existingProduct.controla_inventario !== false);
          if (tracksInventory && stock !== currentStock) {
            const diff = stock - currentStock;
            await registrarMovimiento({
              producto_id: existingProduct.id,
              tipo: 'ajuste',
              cantidad: Math.abs(diff),
              motivo: `Ajuste automático por importación CSV (Stock anterior: ${currentStock} -> Nuevo: ${stock})`
            });
          }
          updatedCount++;
        } else {
          // Crear producto
          const newProduct = {
            codigo,
            codigo_barras,
            nombre,
            descripcion: row.descripcion || '',
            precio_costo: costo,
            precio_venta: precio_venta,
            stock: 0, // Se inicializará con el movimiento
            stock_minimo,
            categoria_id,
            proveedor_id,
            estado: 'activo',
            controla_inventario: !indefinidoCheck
          };

          const created = await createProducto(newProduct);

          // Registrar entrada de inventario inicial (si controla inventario)
          if (!indefinidoCheck && stock !== 0) {
            await registrarMovimiento({
              producto_id: created.id,
              tipo: 'entrada',
              cantidad: stock,
              motivo: 'Carga inicial por importación CSV'
            });
          }
          createdCount++;
        }
      } catch (err) {
        console.error('Error importando producto en fila:', i, err);
        errorsCount++;
      }
    }

    setIsProcessing(false);
    setStatusMessage(`Importación completada: ${createdCount} creados, ${updatedCount} actualizados, ${errorsCount} omitidos/errores.`);
    setTimeout(() => {
      onImportComplete();
      onClose();
    }, 2500);
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: '650px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileSpreadsheet size={24} color="var(--admin-success)" />
            Importar Productos desde CSV
          </h3>
          <button className="modal-close" onClick={onClose} disabled={isProcessing}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {isProcessing ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div className="spinner" style={{ margin: '0 auto 1.5rem auto' }}></div>
              <p style={{ fontWeight: 600 }}>Procesando importación... {progress}%</p>
              <div style={{
                background: '#E5E7EB',
                borderRadius: '1rem',
                height: '8px',
                width: '100%',
                marginTop: '1rem',
                overflow: 'hidden'
              }}>
                <div style={{
                  background: 'var(--admin-success)',
                  height: '100%',
                  width: `${progress}%`,
                  transition: 'width 0.2s ease-in-out'
                }}></div>
              </div>
            </div>
          ) : statusMessage ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-success)' }}>
              <Check size={48} style={{ margin: '0 auto 1rem auto' }} />
              <p style={{ fontWeight: 600 }}>{statusMessage}</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--admin-text-muted)', lineHeight: '1.4' }}>
                Carga un archivo CSV o pega el contenido. El sistema identificará los productos por <strong>código</strong> o <strong>código de barras</strong>. 
                Si ya existen, actualizará sus precios y ajustará el inventario. Si no, los creará automáticamente.
              </p>

              {/* Botón de Cargar Archivo */}
              <div style={{
                border: '2px dashed var(--admin-border)',
                borderRadius: '0.5rem',
                padding: '2rem',
                textAlign: 'center',
                backgroundColor: '#F9FAFB',
                cursor: 'pointer',
                position: 'relative'
              }}>
                <input 
                  type="file" 
                  accept=".csv" 
                  onChange={handleFileUpload} 
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    opacity: 0,
                    cursor: 'pointer'
                  }} 
                />
                <Upload size={32} color="var(--admin-text-muted)" style={{ margin: '0 auto 0.5rem auto' }} />
                <p style={{ fontWeight: 500, fontSize: '0.95rem' }}>
                  {fileName ? `Archivo: ${fileName}` : 'Haz clic para seleccionar archivo CSV o arrástralo aquí'}
                </p>
                <p style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginTop: '0.25rem' }}>Solo archivos .csv</p>
              </div>

              {/* Alternativa: Pegar CSV */}
              <div className="form-group">
                <label className="form-label">O pega el texto CSV directamente:</label>
                <textarea 
                  className="form-textarea" 
                  rows={4} 
                  placeholder="codigo,nombre,precio_costo,precio_venta,stock&#10;P001,Producto A,10.00,15.00,50&#10;P002,Producto B,5.00,7.50,100"
                  value={csvText}
                  onChange={handleTextChange}
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
                />
              </div>

              {/* Opción marcar inventario indefinido */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0' }}>
                <input 
                  type="checkbox" 
                  id="mark-indefinido"
                  checked={indefinidoCheck}
                  onChange={(e) => setIndefinidoCheck(e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="mark-indefinido" style={{ fontSize: '0.9rem', fontWeight: 500, cursor: 'pointer', userSelect: 'none' }}>
                  Marcar inventario como indefinido (no controla stock)
                </label>
              </div>

              {error && (
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem', 
                  color: 'var(--admin-danger)', 
                  backgroundColor: '#FEF2F2', 
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  fontSize: '0.9rem'
                }}>
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </div>
              )}

              {parsedData.length > 0 && (
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>Vista Previa de Filas ({parsedData.length} registros encontrados):</h4>
                  <div style={{ 
                    maxHeight: '150px', 
                    overflowY: 'auto', 
                    border: '1px solid var(--admin-border)',
                    borderRadius: '0.5rem',
                    fontSize: '0.8rem',
                    backgroundColor: 'white'
                  }}>
                    <table className="admin-table" style={{ margin: 0 }}>
                      <thead>
                        <tr style={{ backgroundColor: '#F3F4F6' }}>
                          <th>Código</th>
                          <th>Nombre</th>
                          <th>Costo</th>
                          <th>Precio</th>
                          <th>Stock</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedData.slice(0, 5).map((row, index) => (
                          <tr key={index}>
                            <td>{row.codigo || row.code || '-'}</td>
                            <td>{row.nombre || row.name || row.producto || '-'}</td>
                            <td>${row.costo || row.precio_costo || row.cost || '0'}</td>
                            <td>${row.precio || row.precio_venta || row.price || '0'}</td>
                            <td>{row.stock || row.cantidad || row.qty || '0'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {parsedData.length > 5 && (
                      <div style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--admin-text-muted)', borderTop: '1px solid var(--admin-border)' }}>
                        Y {parsedData.length - 5} filas más...
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={isProcessing}>Cancelar</button>
          <button 
            type="button" 
            className="btn-primary" 
            onClick={startImport} 
            disabled={isProcessing || parsedData.length === 0}
            style={{ backgroundColor: 'var(--admin-success)', borderColor: 'var(--admin-success)' }}
          >
            Comenzar Importación
          </button>
        </div>
      </div>
    </div>
  );
};

export default CSVImportModal;

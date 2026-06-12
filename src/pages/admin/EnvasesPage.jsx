import React, { useState, useEffect } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { Search, History, Package, Filter } from 'lucide-react';

const getEmpresaId = () => {
  return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
};

const EnvasesPage = () => {
  const [prestamos, setPrestamos] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('prestamos'); // 'prestamos' | 'vendidos' | 'movimientos'

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadData = async () => {
    setIsLoading(true);
    const client = getSupabaseClient();
    if (!client) return;

    try {
      const empresaId = getEmpresaId();

      // Load all loans
      const { data: prestamosData, error: prestamosErr } = await client
        .from('envases_prestados')
        .select(`
          *,
          cliente:clientes(nombre),
          producto:productos(nombre, codigo)
        `)
        .eq('empresa_id', empresaId)
        .order('creado_en', { ascending: false });

      if (prestamosErr) throw prestamosErr;
      setPrestamos(prestamosData || []);

      // Load all movements
      const { data: movsData, error: movsErr } = await client
        .from('movimientos_envases')
        .select(`
          *,
          cliente:clientes(nombre),
          producto:productos(nombre, codigo),
          usuario:usuarios(nombre)
        `)
        .eq('empresa_id', empresaId)
        .order('creado_en', { ascending: false });

      if (movsErr) throw movsErr;
      setMovimientos(movsData || []);

    } catch (err) {
      console.error('Error cargando reportes de envases:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute metrics
  const totalPrestados = prestamos.reduce((sum, item) => sum + parseFloat(item.cantidad_envases || 0), 0);
  const totalDevueltos = prestamos.reduce((sum, item) => sum + parseFloat(item.cantidad_devuelta || 0), 0);
  const totalPendientes = totalPrestados - totalDevueltos;

  // Filtered lists
  const filteredPrestamos = prestamos.filter(p => {
    const matchesSearch = 
      (p.cliente?.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.producto?.nombre || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = 
      statusFilter === 'all' ||
      (statusFilter === 'pendiente' && p.estado !== 'devuelto') ||
      (statusFilter === 'devuelto' && p.estado === 'devuelto');

    return matchesSearch && matchesStatus;
  });

  const vendidos = movimientos.filter(m => m.tipo_movimiento === 'ENVASE_VENDIDO');
  const filteredVendidos = vendidos.filter(v => 
    (v.cliente?.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.producto?.nombre || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredMovimientos = movimientos.filter(m => 
    (m.cliente?.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (m.producto?.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (m.tipo_movimiento || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Gestión General de Envases Retornables</h1>
        <button className="btn-secondary" onClick={loadData}>
          <History size={16} style={{ marginRight: '0.4rem' }} /> Actualizar
        </button>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ padding: '1.25rem', backgroundColor: 'white', border: '1px solid var(--admin-border)', borderRadius: '0.5rem', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 700 }}>Total Prestados</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--admin-primary)', marginTop: '0.25rem' }}>{totalPrestados.toFixed(0)}</div>
        </div>
        <div style={{ padding: '1.25rem', backgroundColor: 'white', border: '1px solid var(--admin-border)', borderRadius: '0.5rem', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 700 }}>Total Devueltos</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--admin-success)', marginTop: '0.25rem' }}>{totalDevueltos.toFixed(0)}</div>
        </div>
        <div style={{ padding: '1.25rem', backgroundColor: 'white', border: '1px solid var(--admin-border)', borderRadius: '0.5rem', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 700 }}>Total Vendidos</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#7e22ce', marginTop: '0.25rem' }}>
            {movimientos.filter(m => m.tipo_movimiento === 'ENVASE_VENDIDO').reduce((sum, item) => sum + parseFloat(item.cantidad || 0), 0).toFixed(0)}
          </div>
        </div>
        <div style={{ padding: '1.25rem', backgroundColor: 'white', border: '1px solid var(--admin-border)', borderRadius: '0.5rem', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 700 }}>Pendientes de Devolución</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--admin-danger)', marginTop: '0.25rem' }}>{totalPendientes.toFixed(0)}</div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--admin-border)', marginBottom: '1.5rem', gap: '1rem' }}>
        <button
          style={{
            padding: '0.75rem 1rem',
            border: 'none',
            borderBottom: activeTab === 'prestamos' ? '2px solid var(--admin-primary)' : '2px solid transparent',
            color: activeTab === 'prestamos' ? 'var(--admin-primary)' : 'var(--admin-text-muted)',
            backgroundColor: 'transparent',
            fontWeight: 700,
            cursor: 'pointer'
          }}
          onClick={() => { setActiveTab('prestamos'); setSearchTerm(''); }}
        >
          Préstamos Activos
        </button>
        <button
          style={{
            padding: '0.75rem 1rem',
            border: 'none',
            borderBottom: activeTab === 'vendidos' ? '2px solid var(--admin-primary)' : '2px solid transparent',
            color: activeTab === 'vendidos' ? 'var(--admin-primary)' : 'var(--admin-text-muted)',
            backgroundColor: 'transparent',
            fontWeight: 700,
            cursor: 'pointer'
          }}
          onClick={() => { setActiveTab('vendidos'); setSearchTerm(''); }}
        >
          Envases Vendidos
        </button>
        <button
          style={{
            padding: '0.75rem 1rem',
            border: 'none',
            borderBottom: activeTab === 'movimientos' ? '2px solid var(--admin-primary)' : '2px solid transparent',
            color: activeTab === 'movimientos' ? 'var(--admin-primary)' : 'var(--admin-text-muted)',
            backgroundColor: 'transparent',
            fontWeight: 700,
            cursor: 'pointer'
          }}
          onClick={() => { setActiveTab('movimientos'); setSearchTerm(''); }}
        >
          Historial de Movimientos
        </button>
      </div>

      {/* Search and Filters */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
          <input
            type="text"
            className="form-input"
            placeholder="Buscar por cliente o producto..."
            style={{ paddingLeft: '2.5rem' }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {activeTab === 'prestamos' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={16} color="var(--admin-text-muted)" />
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ width: '180px', padding: '0.35rem' }}
            >
              <option value="all">Todos los Estados</option>
              <option value="pendiente">Pendientes de Devolución</option>
              <option value="devuelto">Devueltos Completamente</option>
            </select>
          </div>
        )}
      </div>

      {/* Table Container */}
      <div className="table-container">
        {isLoading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>Cargando datos...</div>
        ) : (
          <>
            {activeTab === 'prestamos' && (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Producto</th>
                    <th style={{ textAlign: 'center' }}>Prestados</th>
                    <th style={{ textAlign: 'center' }}>Devueltos</th>
                    <th style={{ textAlign: 'center' }}>Pendientes</th>
                    <th>Fecha Préstamo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPrestamos.length === 0 ? (
                    <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No se encontraron préstamos.</td></tr>
                  ) : (
                    filteredPrestamos.map(p => {
                      const pendientes = parseFloat(p.cantidad_envases) - parseFloat(p.cantidad_devuelta || 0);
                      return (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 600 }}>{p.cliente?.nombre || 'Consumidor Final'}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Package size={16} color="var(--admin-text-muted)" />
                              {p.producto?.nombre || 'Producto Desconocido'}
                            </div>
                          </td>
                          <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{p.cantidad_envases}</td>
                          <td style={{ textAlign: 'center', color: '#166534' }}>{p.cantidad_devuelta || 0}</td>
                          <td style={{ textAlign: 'center', color: pendientes > 0 ? 'var(--admin-danger)' : '#166534', fontWeight: 'bold' }}>{pendientes}</td>
                          <td>{p.fecha_prestamo}</td>
                          <td>
                            <span className="status-badge" style={{
                              backgroundColor: p.estado === 'devuelto' ? '#dcfce7' : '#fee2e2',
                              color: p.estado === 'devuelto' ? '#15803d' : 'var(--admin-danger)',
                              border: 'none'
                            }}>
                              {p.estado === 'devuelto' ? 'Devuelto' : (p.estado === 'parcialmente_devuelto' ? 'Parcial' : 'Pendiente')}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}

            {activeTab === 'vendidos' && (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Producto</th>
                    <th style={{ textAlign: 'center' }}>Cantidad Vendida</th>
                    <th>Fecha</th>
                    <th>Detalles</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVendidos.length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}>No se encontraron registros de envases vendidos.</td></tr>
                  ) : (
                    filteredVendidos.map(v => (
                      <tr key={v.id}>
                        <td style={{ fontWeight: 600 }}>{v.cliente?.nombre || 'Consumidor Final'}</td>
                        <td>{v.producto?.nombre || 'Producto Desconocido'}</td>
                        <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{v.cantidad}</td>
                        <td>{v.fecha}</td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>{v.notas || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {activeTab === 'movimientos' && (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Fecha y Hora</th>
                    <th>Cliente</th>
                    <th>Producto</th>
                    <th>Movimiento</th>
                    <th style={{ textAlign: 'center' }}>Cantidad</th>
                    <th>Usuario</th>
                    <th>Notas</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMovimientos.length === 0 ? (
                    <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No se encontraron movimientos.</td></tr>
                  ) : (
                    filteredMovimientos.map(m => (
                      <tr key={m.id}>
                        <td>{new Date(m.creado_en).toLocaleString()}</td>
                        <td style={{ fontWeight: 600 }}>{m.cliente?.nombre || 'Consumidor Final'}</td>
                        <td>{m.producto?.nombre || 'Producto Desconocido'}</td>
                        <td>
                          <span style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: '1rem',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            backgroundColor: m.tipo_movimiento === 'DEVOLUCION_ENVASE' || m.tipo_movimiento === 'DEVOLVIO_VACIOS' ? '#D1FAE5' : '#FEE2E2',
                            color: m.tipo_movimiento === 'DEVOLUCION_ENVASE' || m.tipo_movimiento === 'DEVOLVIO_VACIOS' ? '#065F46' : '#991B1B'
                          }}>
                            {m.tipo_movimiento}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{m.cantidad}</td>
                        <td>{m.usuario?.nombre || 'N/A'}</td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>{m.notas || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default EnvasesPage;

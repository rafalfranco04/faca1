import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  ShoppingCart, 
  TrendingUp, 
  AlertTriangle, 
  RefreshCw,
  User,
  Calendar,
  Flame,
  Award
} from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';

const DashboardPage = () => {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [details, setDetails] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Date Range and Preset Filters
  const [datePreset, setDatePreset] = useState('mes'); // 'hoy', 'semana', 'mes', 'general'
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const getEmpresaId = () => {
    return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
  };

  const handlePresetChange = (preset) => {
    setDatePreset(preset);
    const today = new Date().toISOString().split('T')[0];
    
    if (preset === 'hoy') {
      setStartDate(today);
      setEndDate(today);
    } else if (preset === 'semana') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      setStartDate(d.toISOString().split('T')[0]);
      setEndDate(today);
    } else if (preset === 'mes') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      setStartDate(d.toISOString().split('T')[0]);
      setEndDate(today);
    } else if (preset === 'general') {
      setStartDate('');
      setEndDate('');
    }
  };

  const loadDashboardData = async () => {
    setIsLoading(true);
    const client = getSupabaseClient();
    if (!client) {
      setIsLoading(false);
      return;
    }

    try {
      const empresa_id = getEmpresaId();

      // 1. Fetch sales
      const { data: salesData, error: salesErr } = await client
        .from('ventas')
        .select('*, cliente:clientes(*)')
        .eq('empresa_id', empresa_id);
      if (salesErr) throw salesErr;

      // 2. Fetch products
      const { data: prodsData, error: prodsErr } = await client
        .from('productos')
        .select('*')
        .eq('empresa_id', empresa_id);
      if (prodsErr) throw prodsErr;

      // 3. Fetch recent cashier sessions
      const { data: sessData, error: sessErr } = await client
        .from('sesiones_caja')
        .select('*, usuario:usuarios!usuario_id(nombre)')
        .eq('empresa_id', empresa_id)
        .order('fecha_apertura', { ascending: false });
      if (sessErr) throw sessErr;

      // 4. Fetch expenses
      const { data: expData, error: expErr } = await client
        .from('gastos')
        .select('*')
        .eq('empresa_id', empresa_id);
      if (expErr) throw expErr;

      // 5. Fetch all detail_ventas for calculating top products
      const { data: detailsData, error: detailsErr } = await client
        .from('detalle_ventas')
        .select(`
          venta_id,
          cantidad,
          subtotal,
          producto:productos(nombre, precio_venta)
        `);
      if (detailsErr) throw detailsErr;

      setSales(salesData || []);
      setProducts(prodsData || []);
      setSessions(sessData || []);
      setExpenses(expData || []);
      setDetails(detailsData || []);
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Filter datasets dynamically based on start/end date
  const filteredSales = sales.filter(s => {
    const saleDate = s.fecha; // 'YYYY-MM-DD'
    const matchesStart = startDate ? saleDate >= startDate : true;
    const matchesEnd = endDate ? saleDate <= endDate : true;
    return matchesStart && matchesEnd;
  });

  const activeSales = filteredSales.filter(s => s.estado === 'ACTIVA');
  const filteredExpenses = expenses.filter(e => {
    const expDate = e.fecha || (e.creado_en ? e.creado_en.split('T')[0] : '');
    const matchesStart = startDate ? expDate >= startDate : true;
    const matchesEnd = endDate ? expDate <= endDate : true;
    return matchesStart && matchesEnd;
  });

  // KPI Calculations
  const totalRevenue = activeSales.reduce((acc, s) => acc + Number(s.total), 0);
  const totalTransactions = activeSales.length;
  const averageTicket = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;
  
  // Stock alerts (always based on current live stock)
  const lowStockProducts = products.filter(p => p.stock <= (p.stock_minimo || 0) && p.estado === 'activo');
  const lowStockCount = lowStockProducts.length;

  // Inventory valuation
  const totalInventoryStock = products.reduce((acc, p) => acc + Number(p.stock || 0), 0);
  const totalCostValuation = products.reduce((acc, p) => acc + (Number(p.precio_costo || 0) * Number(p.stock || 0)), 0);
  const totalRetailValuation = products.reduce((acc, p) => acc + (Number(p.precio_venta || 0) * Number(p.stock || 0)), 0);

  // Payment methods breakdown (filtered by dates)
  let cashSalesTotal = 0;
  let yappySalesTotal = 0;
  let cardSalesTotal = 0;
  let transferSalesTotal = 0;
  let creditSalesTotal = 0;

  activeSales.forEach(s => {
    if (Array.isArray(s.metodo_pago_detalles)) {
      s.metodo_pago_detalles.forEach(pay => {
        const m = pay.metodo?.toLowerCase();
        const amt = parseFloat(pay.monto) || 0;
        if (m === 'efectivo') cashSalesTotal += amt;
        else if (m === 'yappy') yappySalesTotal += amt;
        else if (m === 'tarjeta' || m === 'card') cardSalesTotal += amt;
        else if (m === 'transferencia' || m === 'transfer') transferSalesTotal += amt;
        else if (m === 'credito' || m === 'credit') creditSalesTotal += amt;
      });
    } else {
      cashSalesTotal += Number(s.total);
    }
  });

  const totalExpenses = filteredExpenses.reduce((acc, e) => acc + Number(e.monto || 0), 0);

  // Top products calculations filtered by date range
  const salesIds = new Set(activeSales.map(s => s.id));
  const productSalesMap = {};

  details.forEach(det => {
    if (salesIds.has(det.venta_id) && det.producto && det.producto.nombre) {
      const pName = det.producto.nombre;
      if (!productSalesMap[pName]) {
        productSalesMap[pName] = { nombre: pName, cantidad: 0, ingresos: 0 };
      }
      productSalesMap[pName].cantidad += Number(det.cantidad || 0);
      productSalesMap[pName].ingresos += Number(det.subtotal || 0);
    }
  });

  const sortedTopProducts = Object.values(productSalesMap)
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 5);

  const maxSoldQty = sortedTopProducts.length > 0 ? sortedTopProducts[0].cantidad : 1;

  // Filter recent shifts by date range
  const filteredSessions = sessions.filter(s => {
    const sDate = s.fecha_apertura ? s.fecha_apertura.split('T')[0] : '';
    const matchesStart = startDate ? sDate >= startDate : true;
    const matchesEnd = endDate ? sDate <= endDate : true;
    return matchesStart && matchesEnd;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>Dashboard del Administrador</h1>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--admin-text-muted)' }}>
            Monitoree en tiempo real el rendimiento general de su negocio
          </p>
        </div>
        <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={loadDashboardData}>
          <RefreshCw size={16} />
          Actualizar
        </button>
      </div>

      {/* Dynamic Filter Bar */}
      <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Filtro de Fecha Rápido</label>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button 
              className={datePreset === 'hoy' ? 'btn-primary' : 'btn-secondary'} 
              style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: '32px' }}
              onClick={() => handlePresetChange('hoy')}
            >
              Hoy
            </button>
            <button 
              className={datePreset === 'semana' ? 'btn-primary' : 'btn-secondary'} 
              style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: '32px' }}
              onClick={() => handlePresetChange('semana')}
            >
              Últimos 7 días
            </button>
            <button 
              className={datePreset === 'mes' ? 'btn-primary' : 'btn-secondary'} 
              style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: '32px' }}
              onClick={() => handlePresetChange('mes')}
            >
              Últimos 30 días
            </button>
            <button 
              className={datePreset === 'general' ? 'btn-primary' : 'btn-secondary'} 
              style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: '32px' }}
              onClick={() => handlePresetChange('general')}
            >
              Todo el Historial
            </button>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Desde</label>
          <input 
            type="date" 
            className="form-input" 
            value={startDate} 
            onChange={(e) => { setStartDate(e.target.value); setDatePreset(''); }}
            style={{ height: '32px', width: '140px', fontSize: '0.85rem' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Hasta</label>
          <input 
            type="date" 
            className="form-input" 
            value={endDate} 
            onChange={(e) => { setEndDate(e.target.value); setDatePreset(''); }}
            style={{ height: '32px', width: '140px', fontSize: '0.85rem' }}
          />
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem', fontSize: '1.1rem', color: 'var(--admin-text-muted)' }}>
          Cargando métricas y análisis de negocio...
        </div>
      ) : (
        <>
          {/* Top Row KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
            {/* KPI 1 */}
            <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Ventas Totales</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--admin-primary)', marginTop: '0.5rem' }}>
                  ${totalRevenue.toFixed(2)}
                </div>
              </div>
              <div style={{ backgroundColor: 'rgba(233,30,140,0.1)', color: 'var(--admin-primary)', padding: '0.75rem', borderRadius: '0.5rem' }}>
                <DollarSign size={24} />
              </div>
            </div>

            {/* KPI 2 */}
            <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Transacciones</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--admin-success)', marginTop: '0.5rem' }}>
                  {totalTransactions}
                </div>
              </div>
              <div style={{ backgroundColor: 'rgba(16,185,129,0.1)', color: 'var(--admin-success)', padding: '0.75rem', borderRadius: '0.5rem' }}>
                <ShoppingCart size={24} />
              </div>
            </div>

            {/* KPI 3 */}
            <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Ticket Promedio</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--admin-text)', marginTop: '0.5rem' }}>
                  ${averageTicket.toFixed(2)}
                </div>
              </div>
              <div style={{ backgroundColor: 'rgba(59,130,246,0.1)', color: '#3b82f6', padding: '0.75rem', borderRadius: '0.5rem' }}>
                <TrendingUp size={24} />
              </div>
            </div>

            {/* KPI 4 */}
            <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Alertas de Stock</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: lowStockCount > 0 ? 'var(--admin-danger)' : 'var(--admin-text)', marginTop: '0.5rem' }}>
                  {lowStockCount}
                </div>
              </div>
              <div style={{ 
                backgroundColor: lowStockCount > 0 ? 'rgba(239,68,68,0.1)' : 'rgba(107,114,128,0.1)', 
                color: lowStockCount > 0 ? 'var(--admin-danger)' : 'var(--admin-text-muted)', 
                padding: '0.75rem', 
                borderRadius: '0.5rem' 
              }}>
                <AlertTriangle size={24} />
              </div>
            </div>
          </div>

          {/* Core Analytics Sections */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1.2fr', gap: '1.5rem' }}>
            
            {/* Column 1: Financial & Sessions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Payment Methods Card */}
              <div className="card" style={{ padding: '1.5rem', border: '1px solid var(--admin-border)' }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Ventas por Método de Pago</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem', textAlign: 'center' }}>
                  <div style={{ padding: '0.75rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', backgroundColor: 'rgba(0,0,0,0.01)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Efectivo</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.25rem' }}>${cashSalesTotal.toFixed(2)}</div>
                  </div>
                  <div style={{ padding: '0.75rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', backgroundColor: 'rgba(0,186,242,0.05)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#00BAF2', fontWeight: 600 }}>Yappy</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.25rem', color: '#00BAF2' }}>${yappySalesTotal.toFixed(2)}</div>
                  </div>
                  <div style={{ padding: '0.75rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', backgroundColor: 'rgba(59,130,246,0.05)' }}>
                    <div style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: 600 }}>Tarjeta</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.25rem', color: '#3b82f6' }}>${cardSalesTotal.toFixed(2)}</div>
                  </div>
                  <div style={{ padding: '0.75rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', backgroundColor: 'rgba(16,185,129,0.05)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-success)', fontWeight: 600 }}>Transferencia</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.25rem', color: 'var(--admin-success)' }}>${transferSalesTotal.toFixed(2)}</div>
                  </div>
                  <div style={{ padding: '0.75rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', backgroundColor: 'rgba(233,30,140,0.05)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-primary)', fontWeight: 600 }}>Crédito</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.25rem', color: 'var(--admin-primary)' }}>${creditSalesTotal.toFixed(2)}</div>
                  </div>
                </div>
              </div>

              {/* Recent Sessions (Scrollable) */}
              <div className="card" style={{ padding: '1.5rem', border: '1px solid var(--admin-border)' }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Últimos Turnos de Caja (Filtrado)</h3>
                <div style={{ maxHeight: '250px', overflowY: 'auto', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                  <table className="admin-table" style={{ margin: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 10 }}>
                      <tr>
                        <th>Usuario</th>
                        <th>Apertura</th>
                        <th>Base</th>
                        <th>Cierre</th>
                        <th>Diferencia</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSessions.length === 0 ? (
                        <tr><td colSpan="6" style={{ textAlign: 'center', padding: '1rem', color: 'var(--admin-text-muted)' }}>No hay turnos registrados en este período.</td></tr>
                      ) : (
                        filteredSessions.map(s => (
                          <tr key={s.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                <User size={14} style={{ color: 'var(--admin-text-muted)' }} />
                                <span>{s.usuario?.nombre || 'Cajero'}</span>
                              </div>
                            </td>
                            <td style={{ fontSize: '0.8rem' }}>{new Date(s.fecha_apertura).toLocaleString('es-PA', { dateStyle: 'short', timeStyle: 'short' })}</td>
                            <td>${s.monto_apertura.toFixed(2)}</td>
                            <td>{s.monto_cierre !== null ? `$${s.monto_cierre.toFixed(2)}` : '-'}</td>
                            <td>
                              {s.diferencia !== null ? (
                                <span style={{ color: s.diferencia === 0 ? 'var(--admin-success)' : s.diferencia > 0 ? 'var(--admin-primary)' : 'var(--admin-danger)', fontWeight: 600 }}>
                                  ${s.diferencia.toFixed(2)}
                                </span>
                              ) : '-'}
                            </td>
                            <td>
                              <span className={`status-badge status-${s.estado === 'ABIERTA' ? 'activo' : 'inactivo'}`}>
                                {s.estado}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

            {/* Column 2: Inventory Valuation & Top Products */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Valuation Card */}
              <div className="card" style={{ padding: '1.5rem', border: '1px solid var(--admin-border)' }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Valoración de Inventario</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span>Total Artículos:</span>
                    <strong>{totalInventoryStock}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span>Valor Costo:</span>
                    <strong>${totalCostValuation.toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span>Valor de Venta Estimado:</span>
                    <strong style={{ color: 'var(--admin-primary)' }}>${totalRetailValuation.toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', borderTop: '1px solid var(--admin-border)', paddingTop: '0.5rem' }}>
                    <span>Margen Comercial Bruto:</span>
                    <strong style={{ color: 'var(--admin-success)' }}>
                      ${(totalRetailValuation - totalCostValuation).toFixed(2)} 
                      ({totalRetailValuation > 0 ? (((totalRetailValuation - totalCostValuation) / totalRetailValuation) * 100).toFixed(1) : 0}%)
                    </strong>
                  </div>
                </div>
              </div>

              {/* Top Products Card (Highlighted) */}
              <div className="card" style={{ padding: '1.5rem', border: '1px solid var(--admin-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Flame size={18} style={{ color: '#F59E0B' }} />
                    Artículos Más Vendidos
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)', fontWeight: 500 }}>Rank #5</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                  {sortedTopProducts.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '1rem', fontSize: '0.85rem' }}>No hay ventas registradas aún.</div>
                  ) : (
                    sortedTopProducts.map((p, idx) => {
                      const pct = Math.min(100, Math.max(10, (p.cantidad / maxSoldQty) * 100));
                      return (
                        <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              {idx === 0 ? (
                                <span style={{ backgroundColor: '#FEF3C7', color: '#D97706', padding: '0.15rem 0.4rem', borderRadius: '0.25rem', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
                                  <Award size={10} /> #1 TOP
                                </span>
                              ) : (
                                <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>#{idx + 1}</span>
                              )}
                              <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--admin-text)' }}>{p.nombre}</span>
                            </div>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>${p.ingresos.toFixed(2)}</span>
                          </div>
                          
                          {/* Visual popularity progress bar */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ flex: 1, height: '6px', backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                              <div style={{ 
                                width: `${pct}%`, 
                                height: '100%', 
                                backgroundColor: idx === 0 ? '#F59E0B' : 'var(--admin-primary)', 
                                borderRadius: '3px' 
                              }}></div>
                            </div>
                            <span style={{ fontSize: '0.7rem', color: 'var(--admin-text-muted)', minWidth: '45px', textAlign: 'right' }}>
                              {p.cantidad} unds
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>

          </div>
        </>
      )}

    </div>
  );
};

export default DashboardPage;

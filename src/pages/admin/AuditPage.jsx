import React, { useState, useEffect } from 'react';
import { Search, Filter, ShieldAlert, Calendar, Clock, Database } from 'lucide-react';
import { fetchAuditorias } from '../../services/supabaseAudit';

const AuditPage = () => {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState('ALL');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAuditorias();
      setLogs(data || []);
    } catch (error) {
      console.error('Error cargando auditoría:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getActionBadgeColor = (action) => {
    switch (action) {
      case 'PRODUCTO CREADO':
        return { bg: '#D1FAE5', text: '#065F46' }; // Green
      case 'PRODUCTO EDITADO':
        return { bg: '#FEF3C7', text: '#92400E' }; // Yellow/Amber
      case 'CAMBIO PRECIO':
        return { bg: '#E0E7FF', text: '#3730A3' }; // Indigo
      case 'AJUSTE INVENTARIO':
        return { bg: '#FEE2E2', text: '#991B1B' }; // Red
      case 'ENTRADA INVENTARIO':
        return { bg: '#ECFDF5', text: '#047857' }; // Emerald
      case 'SALIDA INVENTARIO':
        return { bg: '#FFF5F5', text: '#C53030' }; // Dark Red
      default:
        return { bg: '#F3F4F6', text: '#374151' }; // Grey
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.accion.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.modulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.detalle_completo && log.detalle_completo.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesModule = selectedModule === 'ALL' || log.modulo === selectedModule;

    return matchesSearch && matchesModule;
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldAlert size={28} color="var(--admin-primary)" />
          Bitácora de Auditoría
        </h1>
      </div>

      <div className="table-container">
        {/* Controles de búsqueda y filtros */}
        <div style={{ 
          padding: '1.5rem', 
          display: 'flex', 
          flexWrap: 'wrap', 
          gap: '1rem', 
          borderBottom: '1px solid var(--admin-border)',
          alignItems: 'center'
        }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Buscar por acción o detalle..." 
              style={{ paddingLeft: '2.5rem' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={18} color="var(--admin-text-muted)" />
            <select 
              className="form-select" 
              style={{ width: '180px', margin: 0 }}
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
            >
              <option value="ALL">Todos los Módulos</option>
              <option value="PRODUCTOS">Productos</option>
              <option value="INVENTARIO">Inventario</option>
              <option value="VENTAS">Ventas</option>
              <option value="COMPRAS">Compras</option>
            </select>
          </div>
        </div>

        {/* Tabla */}
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: '160px' }}>Fecha y Hora</th>
                <th>Módulo</th>
                <th>Acción</th>
                <th>Detalle Completo</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '3rem' }}>Cargando bitácora...</td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron registros de auditoría.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => {
                  const badgeStyle = getActionBadgeColor(log.accion);
                  return (
                    <tr key={log.id}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', fontWeight: 500 }}>
                            <Calendar size={13} color="var(--admin-text-muted)" />
                            {log.fecha ? new Date(log.fecha + 'T00:00:00').toLocaleDateString() : new Date(log.creado_en).toLocaleDateString()}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.80rem', color: 'var(--admin-text-muted)' }}>
                            <Clock size={13} />
                            {log.hora || new Date(log.creado_en).toLocaleTimeString()}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 500 }}>
                          <Database size={15} color="var(--admin-text-muted)" />
                          {log.modulo}
                        </div>
                      </td>
                      <td>
                        <span style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '1rem',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          backgroundColor: badgeStyle.bg,
                          color: badgeStyle.text,
                          display: 'inline-block'
                        }}>
                          {log.accion}
                        </span>
                      </td>
                      <td style={{ 
                        fontSize: '0.9rem', 
                        lineHeight: '1.4', 
                        color: 'var(--admin-text)', 
                        maxWidth: '450px',
                        wordBreak: 'break-word'
                      }}>
                        {log.detalle_completo}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AuditPage;

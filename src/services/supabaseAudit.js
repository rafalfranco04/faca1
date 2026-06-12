// Servicio para conectarse a la tabla de auditoría en Supabase

import { getSupabaseClient } from '../lib/supabase';

const getClient = () => {
  return getSupabaseClient();
};

const getEmpresaId = () => {
  return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
};

export const fetchAuditorias = async () => {
  const client = getClient();
  if (!client) {
    // Retorno simulado si no hay conexión
    return [
      {
        id: '1',
        accion: 'PRODUCTO CREADO',
        modulo: 'PRODUCTOS',
        registro_afectado: 'p1',
        detalle_completo: 'Se creó el producto: Coca Cola (Código: CC-01, Costo: $0.80, Venta: $1.20)',
        fecha: '2026-06-05',
        hora: '12:00:00',
        creado_en: new Date().toISOString()
      },
      {
        id: '2',
        accion: 'CAMBIO PRECIO',
        modulo: 'PRODUCTOS',
        registro_afectado: 'p1',
        detalle_completo: 'Cambio de precio para "Coca Cola". Costo: $0.80 -> $0.85 | Venta: $1.20 -> $1.25',
        fecha: '2026-06-05',
        hora: '12:15:00',
        creado_en: new Date().toISOString()
      },
      {
        id: '3',
        accion: 'AJUSTE INVENTARIO',
        modulo: 'INVENTARIO',
        registro_afectado: 'p1',
        detalle_completo: 'Tipo: ajuste, Cantidad: 10, Motivo: Inventario inicial cargado',
        fecha: '2026-06-05',
        hora: '12:30:00',
        creado_en: new Date().toISOString()
      }
    ];
  }

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('auditoria')
    .select('*')
    .eq('empresa_id', empresa_id)
    .order('creado_en', { ascending: false });

  if (error) {
    console.error('Error fetching auditoria:', error);
    throw error;
  }
  return data;
};

// Servicio para interactuar con la tabla promociones de Supabase

import { getSupabaseClient } from '../lib/supabase';

const getClient = () => {
  return getSupabaseClient();
};

const getEmpresaId = () => {
  return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
};

export const fetchPromociones = async () => {
  const client = getClient();
  if (!client) {
    // Retorno simulado si no hay conexión
    return [
      {
        id: '1',
        nombre: 'Descuento de Temporada',
        tipo: 'porcentaje',
        detalles: { valor: 15, producto_ids: [] },
        fecha_inicio: '2026-06-01',
        fecha_fin: '2026-06-30',
        activo: true
      },
      {
        id: '2',
        nombre: 'Oferta 2x1 en Bebidas',
        tipo: 'lleva_x_paga_y',
        detalles: { lleva: 2, paga: 1, producto_ids: [] },
        fecha_inicio: '2026-06-01',
        fecha_fin: '2026-06-30',
        activo: true
      }
    ];
  }

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('promociones')
    .select('*')
    .eq('empresa_id', empresa_id)
    .order('creado_en', { ascending: false });

  if (error) {
    console.error('Error fetching promociones:', error);
    throw error;
  }
  return data;
};

export const createPromocion = async (promocion) => {
  const client = getClient();
  if (!client) return { ...promocion, id: Math.random().toString() };

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('promociones')
    .insert([{ ...promocion, empresa_id }])
    .select();

  if (error) {
    console.error('Error creating promocion:', error);
    throw error;
  }
  return data[0];
};

export const updatePromocion = async (id, promocionUpdates) => {
  const client = getClient();
  if (!client) return promocionUpdates;

  const { data, error } = await client
    .from('promociones')
    .update(promocionUpdates)
    .eq('id', id)
    .select();

  if (error) {
    console.error('Error updating promocion:', error);
    throw error;
  }
  return data[0];
};

export const deletePromocion = async (id) => {
  const client = getClient();
  if (!client) return true;

  const { error } = await client
    .from('promociones')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting promocion:', error);
    throw error;
  }
  return true;
};

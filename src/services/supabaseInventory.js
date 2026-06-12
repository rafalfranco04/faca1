// Servicio para interactuar con la tabla movimientos_inventario

import { getSupabaseClient } from '../lib/supabase';

// Función auxiliar para obtener el cliente de Supabase
const getClient = () => {
  return getSupabaseClient();
};

const getEmpresaId = () => {
  return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
};

const getUsuarioId = () => {
  try {
    const sessionStr = localStorage.getItem('user_session');
    if (sessionStr) {
      const session = JSON.parse(sessionStr);
      return session.id || null; // Asumiendo que el ID del usuario se guarda aquí
    }
  } catch (e) {
    console.error('Error parseando sesión', e);
  }
  return null;
};

export const fetchMovimientosInventario = async (producto_id = null) => {
  const client = getClient();
  if (!client) return []; // Simulación o manejo offline

  const empresa_id = getEmpresaId();
  let query = client
    .from('movimientos_inventario')
    .select('*, producto:productos(nombre, codigo)')
    .eq('empresa_id', empresa_id)
    .order('creado_en', { ascending: false });

  if (producto_id) {
    query = query.eq('producto_id', producto_id);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data;
};

export const registrarMovimiento = async (movimiento) => {
  const client = getClient();
  if (!client) {
    console.warn("Registrando movimiento simulado (no hay cliente Supabase)", movimiento);
    return movimiento; // Simulación
  }

  const empresa_id = getEmpresaId();
  const usuario_id = getUsuarioId();
  
  const payload = {
    ...movimiento,
    empresa_id,
    usuario_id
  };

  const { data, error } = await client
    .from('movimientos_inventario')
    .insert([payload])
    .select();

  if (error) throw error;
  return data[0];
};

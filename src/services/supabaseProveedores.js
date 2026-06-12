// Servicio para interactuar con la tabla proveedores de Supabase

import { getSupabaseClient } from '../lib/supabase';

const getClient = () => {
  return getSupabaseClient();
};

const getEmpresaId = () => {
  return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
};

export const fetchProveedores = async () => {
  const client = getClient();
  if (!client) {
    // Retorno simulado si no hay conexión
    return [
      { id: '1', nombre: 'Proveedor de Prueba A', telefono: '123456789', correo: 'proveedorA@test.com', direccion: 'Calle Ficticia 123' }
    ];
  }

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('proveedores')
    .select('*')
    .eq('empresa_id', empresa_id)
    .order('nombre', { ascending: true });

  if (error) {
    console.error('Error fetching proveedores:', error);
    throw error;
  }
  return data;
};

export const createProveedor = async (proveedor) => {
  const client = getClient();
  if (!client) return { ...proveedor, id: Math.random().toString() };

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('proveedores')
    .insert([{ ...proveedor, empresa_id }])
    .select();

  if (error) {
    console.error('Error creating proveedor:', error);
    throw error;
  }
  return data[0];
};

export const updateProveedor = async (id, proveedorUpdates) => {
  const client = getClient();
  if (!client) return proveedorUpdates;

  const { data, error } = await client
    .from('proveedores')
    .update(proveedorUpdates)
    .eq('id', id)
    .select();

  if (error) {
    console.error('Error updating proveedor:', error);
    throw error;
  }
  return data[0];
};

export const deleteProveedor = async (id) => {
  const client = getClient();
  if (!client) return true;

  const { error } = await client
    .from('proveedores')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting proveedor:', error);
    throw error;
  }
  return true;
};

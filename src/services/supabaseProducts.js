// Servicio para interactuar con Supabase para el módulo de Productos

import { getSupabaseClient } from '../lib/supabase';

// Función auxiliar para obtener el cliente de Supabase
const getClient = () => {
  return getSupabaseClient();
};

// Obtener empresa_id de la sesión (como se simula en AuthPage)
const getEmpresaId = () => {
  return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
};

export const fetchProductos = async () => {
  const client = getClient();
  if (!client) {
    // Retornamos datos simulados si no hay cliente (para el demo/desarrollo visual)
    return [
      { 
        id: '1', 
        codigo: 'P001', 
        nombre: 'Producto de Prueba', 
        categoria: { nombre: 'Cat 1' }, 
        proveedor: { nombre: 'Proveedor A' }, 
        stock: 10, 
        precio_costo: 10.00,
        precio_venta: 15.50, 
        estado: 'activo',
        ultimo_costo: 9.50,
        fecha_ultima_compra: '2026-06-01',
        proveedor_ultima: { id: 'prov_mock_1', nombre: 'Proveedor de Última Compra' }
      }
    ];
  }

  const empresa_id = getEmpresaId();
  // Incluimos un join con categorías y proveedores
  const { data, error } = await client
    .from('productos')
    .select(`
      *,
      categoria:categorias(id, nombre),
      proveedor:proveedores!proveedor_id(id, nombre)
    `)
    .eq('empresa_id', empresa_id)
    .order('creado_en', { ascending: false });

  if (error) {
    console.error('Error fetching productos:', error);
    throw error;
  }
  return data;
};

export const fetchCategorias = async () => {
  const client = getClient();
  if (!client) return [{ id: 'c1', nombre: 'Categoría 1', descripcion: 'Prueba', estado: 'activo' }];

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('categorias')
    .select('*')
    .eq('empresa_id', empresa_id)
    .order('nombre', { ascending: true });

  if (error) throw error;
  return data;
};

export const createCategoria = async (categoria) => {
  const client = getClient();
  if (!client) return { ...categoria, id: Math.random().toString() };

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('categorias')
    .insert([{ ...categoria, empresa_id }])
    .select();

  if (error) throw error;
  return data[0];
};

export const updateCategoria = async (id, updates) => {
  const client = getClient();
  if (!client) return updates;

  const { data, error } = await client
    .from('categorias')
    .update(updates)
    .eq('id', id)
    .select();

  if (error) throw error;
  return data[0];
};

export const deleteCategoria = async (id) => {
  const client = getClient();
  if (!client) return true;

  const { error } = await client
    .from('categorias')
    .delete()
    .eq('id', id);

  if (error) throw error;
  return true;
};

export const fetchMarcas = async () => {
  const client = getClient();
  if (!client) return [{ id: 'm1', nombre: 'Marca 1', descripcion: 'Prueba', estado: 'activo' }];

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('marcas')
    .select('*')
    .eq('empresa_id', empresa_id)
    .order('nombre', { ascending: true });

  if (error) throw error;
  return data;
};

export const createMarca = async (marca) => {
  const client = getClient();
  if (!client) return { ...marca, id: Math.random().toString() };

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('marcas')
    .insert([{ ...marca, empresa_id }])
    .select();

  if (error) throw error;
  return data[0];
};

export const updateMarca = async (id, updates) => {
  const client = getClient();
  if (!client) return updates;

  const { data, error } = await client
    .from('marcas')
    .update(updates)
    .eq('id', id)
    .select();

  if (error) throw error;
  return data[0];
};

export const deleteMarca = async (id) => {
  const client = getClient();
  if (!client) return true;

  const { error } = await client
    .from('marcas')
    .delete()
    .eq('id', id);

  if (error) throw error;
  return true;
};

export const createProducto = async (producto) => {
  const client = getClient();
  if (!client) return producto; // Simulación

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('productos')
    .insert([{ ...producto, empresa_id }])
    .select();

  if (error) {
    console.error('Error guardando producto [INSERT]:', error);
    console.log('error.message:', error.message);
    console.log('error.details:', error.details);
    console.log('error.hint:', error.hint);
    console.log('error.code:', error.code);
    throw error;
  }
  return data[0];
};

export const updateProducto = async (id, productoUpdates) => {
  const client = getClient();
  if (!client) return productoUpdates; // Simulación

  const { data, error } = await client
    .from('productos')
    .update(productoUpdates)
    .eq('id', id)
    .select();

  if (error) {
    console.error('Error guardando producto [UPDATE]:', error);
    console.log('error.message:', error.message);
    console.log('error.details:', error.details);
    console.log('error.hint:', error.hint);
    console.log('error.code:', error.code);
    throw error;
  }
  return data[0];
};

export const deleteProducto = async (id) => {
  const client = getClient();
  if (!client) return true; // Simulación

  const { error } = await client
    .from('productos')
    .delete()
    .eq('id', id);

  if (error) throw error;
  return true;
};

export const fetchHistorialComprasEmpresa = async () => {
  const client = getClient();
  if (!client) return [];

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('detalle_compras')
    .select(`
      producto_id,
      costo_unitario,
      compra:compras (
        fecha,
        creado_en,
        empresa_id
      )
    `);

  if (error) {
    console.error('Error fetching empresa compra history:', error);
    return [];
  }
  
  return (data || []).filter(item => item.compra?.empresa_id === empresa_id);
};

export const uploadProductImage = async (file) => {
  const client = getClient();
  if (!client) {
    // Retornar una URL temporal simulada
    return URL.createObjectURL(file);
  }

  const fileExt = file.name.split('.').pop();
  const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
  const filePath = `${fileName}`;

  const { data, error } = await client.storage
    .from('productos-imagenes')
    .upload(filePath, file);

  if (error) {
    console.error('Error uploading image to Supabase:', error);
    throw error;
  }

  const { data: { publicUrl } } = client.storage
    .from('productos-imagenes')
    .getPublicUrl(filePath);

  return publicUrl;
};

export const fetchCombos = async () => {
  const client = getClient();
  if (!client) {
    return [
      {
        id: 'c-1',
        nombre: 'Combo Seco + Soda + Hielo',
        descripcion: 'Combo parrandero de Seco Herrerano, Soda de 1.5L y una bolsa de hielo.',
        precio_venta: 12.00,
        estado: 'activo',
        imagen_url: '',
        combo_detalles: [
          { producto_id: '1', cantidad: 1, producto: { nombre: 'Seco Nacional', precio_costo: 6.00 } },
          { producto_id: '2', cantidad: 1, producto: { nombre: 'Soda 1.5L', precio_costo: 1.50 } },
          { producto_id: '3', cantidad: 1, producto: { nombre: 'Bolsa de Hielo', precio_costo: 0.50 } }
        ]
      }
    ];
  }

  const empresa_id = getEmpresaId();
  const { data, error } = await client
    .from('combos')
    .select(`
      *,
      combo_detalles (
        id,
        producto_id,
        cantidad,
        producto:productos (
          id,
          nombre,
          precio_costo,
          precio_venta,
          stock
        )
      )
    `)
    .eq('empresa_id', empresa_id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching combos:', error);
    throw error;
  }
  return data;
};

export const createCombo = async (combo, detalles) => {
  const client = getClient();
  if (!client) return { ...combo, id: Math.random().toString() };

  const empresa_id = getEmpresaId();
  
  // 1. Insertar el combo
  const { data: comboData, error: comboErr } = await client
    .from('combos')
    .insert([{ ...combo, empresa_id }])
    .select();

  if (comboErr) throw comboErr;
  const newCombo = comboData[0];

  // 2. Insertar los detalles del combo
  if (detalles && detalles.length > 0) {
    const formattedDetalles = detalles.map(det => ({
      combo_id: newCombo.id,
      producto_id: det.producto_id,
      cantidad: det.cantidad
    }));

    const { error: detErr } = await client
      .from('combo_detalles')
      .insert(formattedDetalles);

    if (detErr) throw detErr;
  }

  return newCombo;
};

export const updateCombo = async (id, comboUpdates, detalles) => {
  const client = getClient();
  if (!client) return comboUpdates;

  // 1. Actualizar el combo
  const { data, error } = await client
    .from('combos')
    .update(comboUpdates)
    .eq('id', id)
    .select();

  if (error) throw error;

  // 2. Eliminar detalles viejos e insertar los nuevos
  const { error: deleteErr } = await client
    .from('combo_detalles')
    .delete()
    .eq('combo_id', id);

  if (deleteErr) throw deleteErr;

  if (detalles && detalles.length > 0) {
    const formattedDetalles = detalles.map(det => ({
      combo_id: id,
      producto_id: det.producto_id,
      cantidad: det.cantidad
    }));

    const { error: detErr } = await client
      .from('combo_detalles')
      .insert(formattedDetalles);

    if (detErr) throw detErr;
  }

  return data[0];
};

export const deleteCombo = async (id) => {
  const client = getClient();
  if (!client) return true;

  const { error } = await client
    .from('combos')
    .delete()
    .eq('id', id);

  if (error) throw error;
  return true;
};


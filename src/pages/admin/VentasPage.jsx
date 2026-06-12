import React, { useState, useEffect } from 'react';
import { Search, Calendar, Filter, Eye, Printer, X, ShoppingCart, RefreshCw, FileText, Edit, Trash2, Plus } from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';

const VentasPage = () => {
  const [ventas, setVentas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30); // Last 30 days by default
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [metodoFilter, setMetodoFilter] = useState('todos');
  const [estadoFilter, setEstadoFilter] = useState('todos');
  
  // Selected sale details
  const [selectedVenta, setSelectedVenta] = useState(null);
  const [selectedVentaDetalles, setSelectedVentaDetalles] = useState([]);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Edit invoice inline states
  const [products, setProducts] = useState([]);
  const [clients, setClients] = useState([]);
  const [isEditInvoiceModalOpen, setIsEditInvoiceModalOpen] = useState(false);
  const [selectedInvoiceToEdit, setSelectedInvoiceToEdit] = useState(null);
  const [editInvoiceFecha, setEditInvoiceFecha] = useState('');
  const [editInvoiceClienteId, setEditInvoiceClienteId] = useState('');
  const [editInvoiceItems, setEditInvoiceItems] = useState([]);
  const [selectedAddProductId, setSelectedAddProductId] = useState('');
  const [commerceInfo, setCommerceInfo] = useState({
    nombre_comercial: 'FOCA POS',
    logo_url: '',
    ruc: '',
    direccion: '',
    telefono: ''
  });

  const loadInitialData = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    try {
      const empresa_id = getEmpresaId();
      const [prodRes, clRes, configRes, empRes] = await Promise.all([
        client.from('productos').select('*').eq('empresa_id', empresa_id),
        client.from('clientes').select('*').eq('empresa_id', empresa_id),
        client.from('configuraciones_empresa').select('*').eq('empresa_id', empresa_id).maybeSingle(),
        client.from('empresas').select('nombre').eq('id', empresa_id).maybeSingle()
      ]);
      setProducts(prodRes.data || []);
      setClients(clRes.data || []);

      const configData = configRes?.data;
      const empresaData = empRes?.data;
      setCommerceInfo({
        nombre_comercial: configData?.nombre_comercial || empresaData?.nombre || 'FOCA POS',
        logo_url: configData?.logo_url || '',
        ruc: configData?.ruc || '',
        direccion: configData?.direccion || '',
        telefono: configData?.telefono || ''
      });
    } catch (e) {
      console.error("Error loading initial data", e);
    }
  };

  const getEmpresaId = () => {
    return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
  };

  const loadSales = async () => {
    setIsLoading(true);
    const client = getSupabaseClient();
    if (!client) {
      setIsLoading(false);
      return;
    }
    
    try {
      const { data, error } = await client
        .from('ventas')
        .select('*, cliente:clientes(*), usuario:usuarios!usuario_id(nombre)')
        .eq('empresa_id', getEmpresaId())
        .order('creado_en', { ascending: false });
        
      if (error) throw error;
      setVentas(data || []);
    } catch (err) {
      console.error('Error fetching sales:', err);
      alert('Error cargando las ventas.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteInvoice = async (ventaId) => {
    if (!window.confirm('¿Está seguro de que desea ELIMINAR COMPLETAMENTE esta factura y sus registros asociados? Esto restaurará el stock del inventario.')) {
      return;
    }
    const client = getSupabaseClient();
    if (!client) return;

    try {
      // 1. Fetch details to restore stock
      const { data: details, error: detError } = await client
        .from('detalle_ventas')
        .select('*')
        .eq('venta_id', ventaId);

      if (detError) throw detError;

      // 2. Restore stock for each item
      if (details && details.length > 0) {
        for (const item of details) {
          if (item.producto_id) {
            const qtyToRestore = item.es_caja && item.unidades_descontadas ? Number(item.unidades_descontadas) : Number(item.cantidad);
            const { data: prod } = await client.from('productos').select('stock').eq('id', item.producto_id).single();
            if (prod) {
              await client.from('productos').update({ stock: Number(prod.stock) + qtyToRestore }).eq('id', item.producto_id);
            }
          }
        }
      }

      // 3. Delete the sale
      const { error: delError } = await client
        .from('ventas')
        .delete()
        .eq('id', ventaId);

      if (delError) throw delError;

      // 4. Log in auditoria
      const user = JSON.parse(localStorage.getItem('user_session') || '{}');
      const empresa_id = getEmpresaId();
      await client.from('auditoria').insert([{
        empresa_id,
        usuario_id: user.id || null,
        accion: 'ELIMINAR FACTURA',
        modulo: 'Ventas',
        registro_afectado: ventaId,
        detalle_completo: `Factura eliminada por completo por el administrador ${user.nombre || user.email || 'desconocido'}. Stock devuelto al inventario.`
      }]);

      alert('Factura eliminada y stock restaurado exitosamente.');
      loadSales();
    } catch (err) {
      console.error('Error deleting invoice:', err);
      alert('Error al eliminar factura: ' + err.message);
    }
  };

  const calculateEditTotals = () => {
    const subtotal = editInvoiceItems.reduce((acc, item) => acc + (item.qty * item.price), 0);
    const tax = subtotal * 0.07;
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  const handleAddProductToEdit = () => {
    if (!selectedAddProductId) return;
    const prod = products.find(p => p.id === selectedAddProductId);
    if (!prod) return;

    if (editInvoiceItems.some(item => item.producto_id === prod.id)) {
      alert('El producto ya está en la factura. Modifica su cantidad directamente.');
      return;
    }

    const newItem = {
      id: crypto.randomUUID(),
      producto_id: prod.id,
      combo_id: null,
      nombre: prod.nombre,
      qty: 1,
      price: Number(prod.precio_venta),
      es_caja: false,
      presentacion: 'Unidad',
      costo_unitario: Number(prod.precio_costo || 0),
      unidades_descontadas: null
    };

    setEditInvoiceItems([...editInvoiceItems, newItem]);
    setSelectedAddProductId('');
  };

  const handleOpenEditModal = async (creditOrSale) => {
    const isCreditObj = !!creditOrSale.venta_id;
    const ventaId = isCreditObj ? creditOrSale.venta_id : creditOrSale.id;
    const ventaObj = isCreditObj ? creditOrSale.venta : creditOrSale;
    const clienteId = isCreditObj ? creditOrSale.cliente_id : creditOrSale.cliente_id;

    setSelectedInvoiceToEdit(creditOrSale);
    setEditInvoiceFecha(ventaObj?.fecha || '');
    setEditInvoiceClienteId(clienteId || '');
    
    const client = getSupabaseClient();
    if (!client) return;
    
    try {
      const { data: details, error } = await client
        .from('detalle_ventas')
        .select(`
          *,
          producto:productos(nombre),
          combo:combos(nombre)
        `)
        .eq('venta_id', ventaId);
      
      if (error) throw error;
      
      const mapped = (details || []).map(det => ({
        id: det.id,
        producto_id: det.producto_id,
        combo_id: det.combo_id,
        nombre: det.producto?.nombre || det.combo?.nombre || det.presentacion || 'Artículo',
        qty: Number(det.cantidad),
        price: Number(det.precio_unitario),
        es_caja: !!det.es_caja,
        presentacion: det.presentacion || 'Unidad',
        costo_unitario: Number(det.costo_unitario || 0),
        unidades_descontadas: det.unidades_descontadas
      }));
      
      setEditInvoiceItems(mapped);
      setIsEditInvoiceModalOpen(true);
    } catch (err) {
      console.error('Error loading sale details for editing:', err);
      alert('Error cargando detalles de la factura.');
    }
  };

  const handleSaveEditInvoice = async (e) => {
    e.preventDefault();
    if (!selectedInvoiceToEdit) return;

    const isCreditObj = !!selectedInvoiceToEdit.venta_id;
    const ventaId = isCreditObj ? selectedInvoiceToEdit.venta_id : selectedInvoiceToEdit.id;
    const originalVenta = isCreditObj ? selectedInvoiceToEdit.venta : selectedInvoiceToEdit;

    // Check if the sale was or is a credit sale
    const isCredit = (originalVenta.metodo_pago_detalles || []).some(p => p.metodo?.toLowerCase() === 'credito') || isCreditObj;

    if (isCredit && (!editInvoiceClienteId || editInvoiceClienteId === '')) {
      alert('Debe seleccionar un cliente. Ningún crédito puede estar a nombre de Consumidor Final.');
      return;
    }

    const { subtotal, tax, total } = calculateEditTotals();
    if (editInvoiceItems.length === 0) {
      alert('Debe añadir al menos un artículo a la factura.');
      return;
    }

    const client = getSupabaseClient();
    if (!client) return;

    try {
      const user = JSON.parse(localStorage.getItem('user_session') || '{}');
      const empresa_id = getEmpresaId();

      // 1. Fetch old details to restore stock
      const { data: oldDetails } = await client
        .from('detalle_ventas')
        .select('*')
        .eq('venta_id', ventaId);

      if (oldDetails && oldDetails.length > 0) {
        for (const item of oldDetails) {
          if (item.producto_id) {
            const qtyToRestore = item.es_caja && item.unidades_descontadas ? Number(item.unidades_descontadas) : Number(item.cantidad);
            const { data: prod } = await client.from('productos').select('stock').eq('id', item.producto_id).single();
            if (prod) {
              await client.from('productos').update({ stock: Number(prod.stock) + qtyToRestore }).eq('id', item.producto_id);
            }
          }
        }
      }

      // 2. Clean up old details
      await client.from('detalle_ventas').delete().eq('venta_id', ventaId);

      // Adjust payment methods to match the new total
      let updatedMetodoPago = [];
      const oldMetodos = originalVenta.metodo_pago_detalles || [];
      if (oldMetodos.length === 1) {
        updatedMetodoPago = [{
          metodo: oldMetodos[0].metodo,
          monto: total
        }];
      } else if (oldMetodos.length > 1) {
        const oldTotal = oldMetodos.reduce((acc, m) => acc + Number(m.monto || 0), 0) || 1;
        updatedMetodoPago = oldMetodos.map(m => ({
          metodo: m.metodo,
          monto: Number(((Number(m.monto || 0) / oldTotal) * total).toFixed(2))
        }));
      } else {
        updatedMetodoPago = [{ metodo: 'efectivo', monto: total }];
      }

      // 3. Update the main sales record
      const { error: saleErr } = await client
        .from('ventas')
        .update({
          subtotal: subtotal,
          impuesto: tax,
          total: total,
          fecha: editInvoiceFecha,
          cliente_id: editInvoiceClienteId || null,
          metodo_pago_detalles: updatedMetodoPago
        })
        .eq('id', ventaId);

      if (saleErr) throw saleErr;

      // 4. Insert new details and deduct stock
      const detailsInsert = editInvoiceItems.map(item => {
        const row = {
          venta_id: ventaId,
          producto_id: item.producto_id || null,
          combo_id: item.combo_id || null,
          cantidad: item.qty,
          precio_unitario: item.price,
          costo_unitario: item.costo_unitario || 0,
          es_caja: !!item.es_caja,
          subtotal: item.price * item.qty,
          presentacion: item.presentacion || 'Unidad',
          unidades_descontadas: item.es_caja ? (item.qty * (products.find(p => p.id === item.producto_id)?.unidades_por_caja || 1)) : item.qty
        };
        return row;
      });

      const { error: detErr } = await client.from('detalle_ventas').insert(detailsInsert);
      if (detErr) throw detErr;

      // 5. Update stocks
      for (const item of editInvoiceItems) {
        if (item.producto_id) {
          const prodInfo = products.find(p => p.id === item.producto_id);
          const unitsPerBox = prodInfo ? (prodInfo.unidades_por_caja || 1) : 1;
          const qtyToDeduct = item.es_caja ? (item.qty * unitsPerBox) : item.qty;

          const { data: prod } = await client.from('productos').select('stock').eq('id', item.producto_id).single();
          if (prod) {
            await client.from('productos').update({ stock: Number(prod.stock) - qtyToDeduct }).eq('id', item.producto_id);
          }
        }
      }

      // 6. Update accounts receivable record if it exists, or insert if credit sale
      const { data: existingCredit } = await client
        .from('cuentas_por_cobrar')
        .select('*')
        .eq('venta_id', ventaId)
        .maybeSingle();

      if (existingCredit) {
        const { data: creditPayments } = await client
          .from('pagos_credito')
          .select('monto')
          .eq('cuenta_cobrar_id', existingCredit.id);

        const totalPaid = (creditPayments || []).reduce((sum, p) => sum + Number(p.monto || 0), 0);
        const newSaldo = Math.max(0, total - totalPaid);

        const { error: creditErr } = await client
          .from('cuentas_por_cobrar')
          .update({
            cliente_id: editInvoiceClienteId,
            monto_total: total,
            saldo_pendiente: newSaldo
          })
          .eq('id', existingCredit.id);
        if (creditErr) throw creditErr;
      } else if (isCredit) {
        const { error: creditErr } = await client.from('cuentas_por_cobrar').insert([{
          empresa_id,
          cliente_id: editInvoiceClienteId,
          venta_id: ventaId,
          monto_total: total,
          saldo_pendiente: total,
          fecha_vencimiento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }]);
        if (creditErr) throw creditErr;
      }

      // 7. Log in auditoria
      await client.from('auditoria').insert([{
        empresa_id,
        usuario_id: user.id || null,
        accion: 'EDITAR FACTURA DETALLADO',
        modulo: 'Ventas',
        registro_afectado: ventaId,
        detalle_completo: `Factura #${originalVenta.factura_numero || ''} editada detalladamente por el administrador. Nuevo total: $${total.toFixed(2)}.`
      }]);

      alert('Factura y stock actualizados correctamente.');
      setIsEditInvoiceModalOpen(false);
      setSelectedInvoiceToEdit(null);
      setEditInvoiceItems([]);
      loadSales();
    } catch (err) {
      console.error('Error saving invoice detailed edits:', err);
      alert('Error al guardar cambios de la factura: ' + err.message);
    }
  };

  useEffect(() => {
    loadSales();
    loadInitialData();
  }, []);

  const handleViewDetails = async (venta) => {
    setSelectedVenta(venta);
    setIsModalOpen(true);
    setIsDetailsLoading(true);
    
    const client = getSupabaseClient();
    if (!client) {
      setIsDetailsLoading(false);
      return;
    }
    
    try {
      const { data, error } = await client
        .from('detalle_ventas')
        .select(`
          *,
          producto:productos(nombre),
          combo:combos(nombre)
        `)
        .eq('venta_id', venta.id);
        
      if (error) throw error;
      setSelectedVentaDetalles(data || []);
    } catch (err) {
      console.error('Error loading sale details:', err);
    } finally {
      setIsDetailsLoading(false);
    }
  };

  const handlePrintSale = (venta, detalles) => {
    const isCredit = (venta.metodo_pago_detalles || []).some(p => p.metodo?.toLowerCase() === 'credito') || (venta.cuentas_por_cobrar && venta.cuentas_por_cobrar.length > 0);
    const clientObj = venta.cliente || clients.find(cl => cl.id === venta.cliente_id);
    const clientName = clientObj ? clientObj.nombre : 'Consumidor Final';
    const clientPhone = clientObj ? (clientObj.telefono || 'N/A') : 'N/A';
    
    const commerceName = commerceInfo.nombre_comercial || 'FOCA POS';
    const logoUrl = commerceInfo.logo_url || '';
    const ruc = commerceInfo.ruc ? `RUC: ${commerceInfo.ruc}` : '';
    const direccion = commerceInfo.direccion || '';
    const telefono = commerceInfo.telefono ? `Tel: ${commerceInfo.telefono}` : '';

    const sellerName = venta.usuario?.nombre || venta.usuario?.email || 'Vendedor';

    const saleType = isCredit ? 'Crédito' : 'Contado';
    
    let paymentMethodStr = 'Efectivo';
    if (Array.isArray(venta.metodo_pago_detalles)) {
      paymentMethodStr = venta.metodo_pago_detalles
        .map(p => (p.metodo || 'efectivo').toUpperCase())
        .join(' / ');
    }

    const total = parseFloat(venta.total) || 0;
    const subtotal = total;
    const abonos = parseFloat(venta.abonosTotal || 0);
    const pendingTotal = isCredit ? (total - abonos) : 0;

    const itemRows = (detalles || []).map((det, idx) => {
      const qty = det.cantidad || 0;
      const desc = det.producto?.nombre || det.combo?.nombre || det.presentacion || `Producto ${idx+1}`;
      const unit = det.es_caja ? 'Caja' : 'Und';
      const price = parseFloat(det.precio_unitario) || 0;
      const subt = parseFloat(det.subtotal) || (qty * price);
      return `
        <tr>
          <td style="padding: 10px 8px; text-align: left; border-bottom: 1px solid #e2e8f0;">${qty}</td>
          <td style="padding: 10px 8px; text-align: center; border-bottom: 1px solid #e2e8f0; color: #64748b;">0</td>
          <td style="padding: 10px 8px; text-align: left; border-bottom: 1px solid #e2e8f0;">${desc}</td>
          <td style="padding: 10px 8px; text-align: center; border-bottom: 1px solid #e2e8f0; color: #475569;">${unit}</td>
          <td style="padding: 10px 8px; text-align: right; border-bottom: 1px solid #e2e8f0;">B/. ${price.toFixed(2)}</td>
          <td style="padding: 10px 8px; text-align: right; border-bottom: 1px solid #e2e8f0; font-weight: bold;">B/. ${subt.toFixed(2)}</td>
        </tr>
      `;
    }).join('');

    const formatDateSpanish = (dateStr) => {
      if (!dateStr) return '';
      try {
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        const year = parts[0];
        const monthIndex = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        return `${day} de ${months[monthIndex]} de ${year}`;
      } catch (e) {
        return dateStr;
      }
    };

    const dueDateStr = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const dueDateSpanish = formatDateSpanish(dueDateStr);
    const invoiceDateSpanish = formatDateSpanish(venta.fecha);
    const locationUpper = (direccion || 'LA ARENA').split(',')[0].toUpperCase();

    const pagareSection = isCredit ? `
      <div style="margin-top: 40px; border-top: 1px dashed #cbd5e1; padding-top: 20px;">
        <h3 style="text-align: center; text-decoration: underline; font-weight: bold; margin-bottom: 15px; font-size: 14px; letter-spacing: 1px;">PAGARÉ</h3>
        <p style="text-align: justify; font-size: 11px; line-height: 1.6; color: #1e293b; margin-bottom: 15px;">
          Yo, <strong style="text-decoration: underline;">${clientName}</strong>, pagaré incondicionalmente en esta ciudad a la orden de <strong>${commerceName}</strong> por mercadería recibida a mi entera satisfacción, la suma de <strong>B/. ${pendingTotal.toFixed(2)}</strong> el día <strong>${dueDateSpanish || 'N/A'}</strong>.
        </p>
        <p style="text-align: justify; font-size: 11px; line-height: 1.6; color: #1e293b; margin-bottom: 20px;">
          En caso de mora, acepto pagar un interés del 1.5% mensual. El recibo de esta factura constituye aceptación de los términos aquí descritos.
        </p>
        <p style="font-weight: bold; font-size: 11px; margin-bottom: 40px; text-transform: uppercase;">
          ${locationUpper}, ${invoiceDateSpanish}
        </p>
        
        <div style="display: flex; justify-content: space-between; margin-top: 45px; padding: 0 10px;">
          <div style="width: 45%; text-align: center; border-top: 1.5px solid #0f172a; padding-top: 6px; font-size: 10px; font-weight: bold; color: #0f172a; text-transform: uppercase;">
            FIRMA DEL CLIENTE / RECEPTOR
          </div>
          <div style="width: 45%; text-align: center; border-top: 1.5px solid #0f172a; padding-top: 6px; font-size: 10px; font-weight: bold; color: #0f172a; text-transform: uppercase;">
            AUTORIZADO POR ${commerceName}
          </div>
        </div>
      </div>
    ` : '';

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>Factura ${venta.factura_numero || ''}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            margin: 0;
            padding: 20px;
            color: #0f172a;
            background-color: #fff;
            font-size: 12px;
            line-height: 1.5;
          }
          @page {
            size: letter;
            margin: 10mm;
          }
          @media print {
            body {
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <div style="max-width: 800px; margin: 0 auto; padding: 10px; background-color: #ffffff;">
          <!-- HEADER -->
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 25px;">
            <div style="display: flex; align-items: center; gap: 12px;">
              ${logoUrl ? `<img src="${logoUrl}" style="max-height: 55px; max-width: 140px; object-fit: contain;" />` : ''}
              <div>
                <h1 style="font-size: 18px; font-weight: 800; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.5px;">${commerceName}</h1>
                ${ruc ? `<div style="font-size: 10px; color: #475569; font-weight: 500; margin-top: 2px;">${ruc}</div>` : ''}
                ${direccion ? `<div style="font-size: 9px; color: #64748b; margin-top: 1px;">${direccion}</div>` : ''}
                ${telefono ? `<div style="font-size: 9px; color: #64748b; margin-top: 1px;">${telefono}</div>` : ''}
              </div>
            </div>
            
            <div style="display: flex; gap: 6px;">
              <div style="border: 1px solid #cbd5e1; border-radius: 4px; padding: 6px 12px; text-align: center; background-color: #f8fafc; min-width: 90px;">
                <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px;">Factura N°</div>
                <div style="font-size: 12px; font-weight: 800; color: #0f172a; margin-top: 2px;">${venta.factura_numero}</div>
              </div>
              <div style="border: 1px solid #cbd5e1; border-radius: 4px; padding: 6px 12px; text-align: center; background-color: #f8fafc; min-width: 90px;">
                <div style="font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px;">Fecha</div>
                <div style="font-size: 12px; font-weight: 800; color: #0f172a; margin-top: 2px;">${venta.fecha}</div>
              </div>
            </div>
          </div>

          <!-- CLIENT INFO & METADATA -->
          <div style="display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; margin-bottom: 25px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 16px;">
            <div>
              <h3 style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; margin: 0 0 8px 0; letter-spacing: 0.5px;">Datos del Cliente</h3>
              <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">${clientName}</div>
              <div style="font-size: 11px; color: #475569; display: flex; gap: 15px;">
                <span><strong>Teléfono:</strong> ${clientPhone}</span>
              </div>
            </div>
            <div style="border-left: 1px solid #e2e8f0; padding-left: 16px;">
              <h3 style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; margin: 0 0 8px 0; letter-spacing: 0.5px;">Detalles del Pago</h3>
              <div style="font-size: 11px; color: #334155; margin-bottom: 3px;"><strong>Vendedor:</strong> ${sellerName}</div>
              <div style="font-size: 11px; color: #334155; margin-bottom: 3px;"><strong>Condición:</strong> ${saleType.toUpperCase()}</div>
              <div style="font-size: 11px; color: #334155;"><strong>Método:</strong> ${paymentMethodStr}</div>
            </div>
          </div>

          <!-- ITEMS TABLE -->
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px;">
            <thead>
              <tr style="background-color: #0f172a; color: #ffffff;">
                <th style="padding: 8px; text-align: left; font-size: 10px; text-transform: uppercase; border-top-left-radius: 4px; border-bottom-left-radius: 4px; width: 60px;">Cant.</th>
                <th style="padding: 8px; text-align: center; font-size: 10px; text-transform: uppercase; width: 60px;">Dev.</th>
                <th style="padding: 8px; text-align: left; font-size: 10px; text-transform: uppercase;">Descripción del Artículo</th>
                <th style="padding: 8px; text-align: center; font-size: 10px; text-transform: uppercase; width: 60px;">Unid.</th>
                <th style="padding: 8px; text-align: right; font-size: 10px; text-transform: uppercase; width: 100px;">Precio Unit.</th>
                <th style="padding: 8px; text-align: right; font-size: 10px; text-transform: uppercase; border-top-right-radius: 4px; border-bottom-right-radius: 4px; width: 110px;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
          </table>

          <!-- TOTALS SUMMARY -->
          <div style="display: flex; justify-content: flex-end; margin-bottom: 30px;">
            <div style="width: 250px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; font-size: 11px; color: #475569; margin-bottom: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px;">
                <span>Subtotal Bruto:</span>
                <span>B/. ${subtotal.toFixed(2)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 800; color: #0f172a; margin-top: 6px; margin-bottom: 6px;">
                <span>Monto Total:</span>
                <span>B/. ${total.toFixed(2)}</span>
              </div>
              ${isCredit ? `
                <div style="display: flex; justify-content: space-between; font-size: 11px; color: #047857; font-weight: bold; margin-bottom: 6px;">
                  <span>Monto Pagado / Abonos:</span>
                  <span>B/. ${abonos.toFixed(2)}</span>
                </div>
                <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 800; color: #b91c1c; border-top: 1px double #b91c1c; padding-top: 6px;">
                  <span>Saldo Pendiente:</span>
                  <span>B/. ${pendingTotal.toFixed(2)}</span>
                </div>
              ` : ''}
            </div>
          </div>

          <!-- PAGARÉ -->
          ${pagareSection}

        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=800,height=900');
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  // Filter logic
  const filteredSales = ventas.filter(sale => {
    // 1. Search term (Client or Factura)
    const matchesSearch = 
      (sale.factura_numero || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sale.cliente?.nombre || 'consumidor final').toLowerCase().includes(searchTerm.toLowerCase());
      
    // 2. Date filters
    const saleDate = sale.fecha; // 'YYYY-MM-DD'
    const matchesStartDate = startDate ? saleDate >= startDate : true;
    const matchesEndDate = endDate ? saleDate <= endDate : true;
    
    // 3. Payment Method filter
    let matchesMethod = true;
    if (metodoFilter !== 'todos') {
      const payList = sale.metodo_pago_detalles || [];
      matchesMethod = payList.some(p => p.metodo?.toLowerCase() === metodoFilter.toLowerCase());
    }
    
    // 4. Status filter
    const matchesEstado = estadoFilter === 'todos' || sale.estado === estadoFilter;
    
    return matchesSearch && matchesStartDate && matchesEndDate && matchesMethod && matchesEstado;
  });

  // KPI Calculations
  const activeSales = filteredSales.filter(s => s.estado === 'ACTIVA');
  const totalRevenue = activeSales.reduce((acc, curr) => acc + Number(curr.total), 0);
  const totalTax = activeSales.reduce((acc, curr) => acc + Number(curr.impuesto || 0), 0);
  const totalSalesCount = activeSales.length;
  const canceledCount = filteredSales.filter(s => s.estado === 'ANULADA').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>Historial General de Ventas</h1>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--admin-text-muted)' }}>
            Consulte y audite todas las ventas e ingresos registrados por caja
          </p>
        </div>
        <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={loadSales}>
          <RefreshCw size={16} />
          Actualizar
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
        <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Total Ingresos</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--admin-primary)', marginTop: '0.5rem' }}>
            ${totalRevenue.toFixed(2)}
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Impuesto Colectado</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--admin-text)', marginTop: '0.5rem' }}>
            ${totalTax.toFixed(2)}
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Facturas Emitidas</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--admin-success)', marginTop: '0.5rem' }}>
            {totalSalesCount}
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--admin-text-muted)', fontWeight: 600 }}>Facturas Anuladas</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--admin-danger)', marginTop: '0.5rem' }}>
            {canceledCount}
          </div>
        </div>
      </div>

      {/* Filters Form */}
      <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: '250px' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Buscar</label>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="N° factura o cliente..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '2.25rem', height: '38px' }}
            />
          </div>
        </div>
        
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Desde</label>
          <input 
            type="date" 
            className="form-input" 
            value={startDate} 
            onChange={(e) => setStartDate(e.target.value)}
            style={{ height: '38px', width: '150px' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Hasta</label>
          <input 
            type="date" 
            className="form-input" 
            value={endDate} 
            onChange={(e) => setEndDate(e.target.value)}
            style={{ height: '38px', width: '150px' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Método Pago</label>
          <select 
            className="form-input" 
            value={metodoFilter} 
            onChange={(e) => setMetodoFilter(e.target.value)}
            style={{ height: '38px', width: '150px' }}
          >
            <option value="todos">Todos</option>
            <option value="efectivo">Efectivo</option>
            <option value="yappy">Yappy</option>
            <option value="transferencia">Transferencia</option>
            <option value="tarjeta">Tarjeta</option>
            <option value="credito">Crédito</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Estado</label>
          <select 
            className="form-input" 
            value={estadoFilter} 
            onChange={(e) => setEstadoFilter(e.target.value)}
            style={{ height: '38px', width: '120px' }}
          >
            <option value="todos">Todos</option>
            <option value="ACTIVA">Activas</option>
            <option value="ANULADA">Anuladas</option>
          </select>
        </div>
      </div>

      {/* Sales Table */}
      <div className="table-container">
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>N° Factura</th>
                <th>Fecha</th>
                <th>Cajero</th>
                <th>Cliente</th>
                <th>Metodo Pago</th>
                <th>Total</th>
                <th>Estado</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '3rem' }}>Cargando ventas...</td>
                </tr>
              ) : filteredSales.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron registros de ventas que coincidan con los filtros.
                  </td>
                </tr>
              ) : (
                filteredSales.map(sale => {
                  const payMethods = (sale.metodo_pago_detalles || []).map(p => p.metodo?.toUpperCase()).join(', ');
                  return (
                    <tr key={sale.id} style={{ opacity: sale.estado === 'ANULADA' ? 0.6 : 1 }}>
                      <td style={{ fontWeight: 600 }}>{sale.factura_numero}</td>
                      <td>{sale.fecha} {new Date(sale.creado_en).toLocaleTimeString('es-PA', { hour: '2-digit', minute: '2-digit' })}</td>
                      <td>{sale.usuario?.nombre || sale.usuario?.email || 'N/A'}</td>
                      <td>{sale.cliente?.nombre || 'Consumidor Final'}</td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>{payMethods || 'Efectivo'}</td>
                      <td style={{ fontWeight: 700, color: 'var(--admin-primary)' }}>${Number(sale.total).toFixed(2)}</td>
                      <td>
                        <span className={`status-badge status-${sale.estado === 'ACTIVA' ? 'activo' : 'inactivo'}`}>
                          {sale.estado}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons" style={{ justifyContent: 'flex-end', gap: '0.35rem' }}>
                          <button className="btn-icon" onClick={() => handleViewDetails(sale)} title="Ver Detalle">
                            <Eye size={18} />
                          </button>
                          {sale.estado === 'ACTIVA' && (
                            <button className="btn-icon" onClick={() => handleOpenEditModal(sale)} title="Editar Factura">
                              <Edit size={18} />
                            </button>
                          )}
                          <button className="btn-icon delete" onClick={() => handleDeleteInvoice(sale.id)} title="Eliminar Factura">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sale Details Modal */}
      {isModalOpen && selectedVenta && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="card" style={{ width: '90%', maxWidth: '600px', padding: '1.5rem', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <button style={{ position: 'absolute', top: '1rem', right: '1rem', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--admin-text-muted)' }} onClick={() => setIsModalOpen(false)}>
              <X size={24} />
            </button>
            
            <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 700 }}>Detalle de Venta</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.9rem', borderBottom: '1px solid var(--admin-border)', paddingBottom: '1rem' }}>
              <div><strong>Factura N°:</strong> {selectedVenta.factura_numero}</div>
              <div><strong>Fecha:</strong> {selectedVenta.fecha} {new Date(selectedVenta.creado_en).toLocaleTimeString()}</div>
              <div><strong>Cajero:</strong> {selectedVenta.usuario?.nombre || selectedVenta.usuario?.email || 'N/A'}</div>
              <div><strong>Cliente:</strong> {selectedVenta.cliente?.nombre || 'Consumidor Final'}</div>
              <div><strong>Estado:</strong> {selectedVenta.estado}</div>
            </div>

            <h4 style={{ margin: '0.5rem 0 0 0', fontSize: '1rem', fontWeight: 600 }}>Artículos Facturados</h4>
            
            <div style={{ border: '1px solid var(--admin-border)', borderRadius: '0.35rem', overflow: 'hidden' }}>
              <table className="admin-table" style={{ margin: 0 }}>
                <thead>
                  <tr style={{ backgroundColor: 'rgba(0,0,0,0.02)' }}>
                    <th>Artículo</th>
                    <th style={{ textAlign: 'center' }}>Cant</th>
                    <th style={{ textAlign: 'right' }}>P.Unit</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {isDetailsLoading ? (
                    <tr><td colSpan="4" style={{ textAlign: 'center', padding: '1.5rem' }}>Cargando detalles...</td></tr>
                  ) : selectedVentaDetalles.length === 0 ? (
                    <tr><td colSpan="4" style={{ textAlign: 'center', padding: '1.5rem' }}>No hay detalles para esta venta.</td></tr>
                  ) : (
                    selectedVentaDetalles.map(det => {
                      const name = det.producto?.nombre || det.combo?.nombre || det.presentacion || 'Artículo';
                      return (
                        <tr key={det.id}>
                          <td>{name}</td>
                          <td style={{ textAlign: 'center' }}>{det.cantidad}</td>
                          <td style={{ textAlign: 'right' }}>${Number(det.precio_unitario).toFixed(2)}</td>
                          <td style={{ textAlign: 'right' }}>${Number(det.subtotal).toFixed(2)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignSelf: 'flex-end', width: '250px', gap: '0.5rem', marginTop: '0.5rem', borderTop: '1px solid var(--admin-border)', paddingTop: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span>Subtotal:</span>
                <span>${Number(selectedVenta.subtotal).toFixed(2)}</span>
              </div>
              {selectedVenta.descuento > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--admin-success)' }}>
                  <span>Descuento:</span>
                  <span>-${Number(selectedVenta.descuento).toFixed(2)}</span>
                </div>
              )}
              {selectedVenta.impuesto > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span>ITBMS:</span>
                  <span>${Number(selectedVenta.impuesto).toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 700, color: 'var(--admin-primary)' }}>
                <span>Total:</span>
                <span>${Number(selectedVenta.total).toFixed(2)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid var(--admin-border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
              <button 
                className="btn-primary" 
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, justifyContent: 'center' }}
                onClick={() => handlePrintSale(selectedVenta, selectedVentaDetalles)}
              >
                <Printer size={18} />
                Reimprimir Ticket
              </button>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setIsModalOpen(false)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {isEditInvoiceModalOpen && selectedInvoiceToEdit && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="card" style={{ width: '95%', maxWidth: '600px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Editar Factura Detallada</h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>
              Factura: #{selectedInvoiceToEdit.factura_numero || selectedInvoiceToEdit.venta?.factura_numero || 'N/A'}
            </p>
            
            <form onSubmit={handleSaveEditInvoice} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Cliente</label>
                  <select
                    className="form-input"
                    value={editInvoiceClienteId}
                    onChange={(e) => setEditInvoiceClienteId(e.target.value)}
                    style={{ width: '100%', height: '36px' }}
                  >
                    <option value="">Consumidor Final</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Fecha Factura</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editInvoiceFecha}
                    onChange={(e) => setEditInvoiceFecha(e.target.value)}
                    required
                    style={{ width: '100%', height: '36px' }}
                  />
                </div>
              </div>

              {/* Add product section */}
              <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '0.75rem', marginTop: '0.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.35rem' }}>Añadir Artículo</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <select
                    className="form-input"
                    value={selectedAddProductId}
                    onChange={(e) => setSelectedAddProductId(e.target.value)}
                    style={{ flex: 1, height: '36px' }}
                  >
                    <option value="">-- Seleccione un Producto para agregar --</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.nombre} - B/. {Number(p.precio_venta).toFixed(2)}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary" onClick={handleAddProductToEdit} style={{ height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '45px', padding: 0 }}>
                    <Plus size={18} />
                  </button>
                </div>
              </div>

              {/* Items Table */}
              <div style={{ maxHeight: '250px', overflowY: 'auto', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', marginTop: '0.5rem' }}>
                <table className="admin-table" style={{ margin: 0 }}>
                  <thead>
                    <tr style={{ backgroundColor: 'rgba(0,0,0,0.01)' }}>
                      <th>Descripción</th>
                      <th style={{ width: '80px' }}>Cant</th>
                      <th style={{ width: '100px' }}>Precio</th>
                      <th style={{ width: '90px', textAlign: 'right' }}>Total</th>
                      <th style={{ width: '40px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {editInvoiceItems.length === 0 ? (
                      <tr><td colSpan="5" style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--admin-text-muted)' }}>No hay artículos en la factura. Agregue uno arriba.</td></tr>
                    ) : (
                      editInvoiceItems.map((item, idx) => (
                        <tr key={item.id}>
                          <td style={{ fontSize: '0.8rem', fontWeight: 600 }}>{item.nombre}</td>
                          <td>
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              className="form-input"
                              value={item.qty}
                              onChange={(e) => {
                                const updated = [...editInvoiceItems];
                                updated[idx].qty = parseFloat(e.target.value) || 0;
                                setEditInvoiceItems(updated);
                              }}
                              style={{ width: '65px', height: '28px', padding: '0.2rem', textAlign: 'center' }}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="form-input"
                              value={item.price}
                              onChange={(e) => {
                                const updated = [...editInvoiceItems];
                                updated[idx].price = parseFloat(e.target.value) || 0;
                                setEditInvoiceItems(updated);
                              }}
                              style={{ width: '85px', height: '28px', padding: '0.2rem' }}
                            />
                          </td>
                          <td style={{ fontWeight: 700, textAlign: 'right' }}>
                            ${(item.qty * item.price).toFixed(2)}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              className="btn-icon delete"
                              onClick={() => setEditInvoiceItems(editInvoiceItems.filter((_, i) => i !== idx))}
                              style={{ padding: '0.25rem' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Dynamic Totals */}
              {(() => {
                const { subtotal, tax, total } = calculateEditTotals();
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignSelf: 'flex-end', width: '220px', borderTop: '1px solid var(--admin-border)', paddingTop: '0.75rem', marginTop: '0.5rem', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Subtotal:</span>
                      <strong>${subtotal.toFixed(2)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>ITBMS:</span>
                      <strong>${tax.toFixed(2)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem', color: 'var(--admin-primary)', borderTop: '1.5px solid var(--admin-border)', paddingTop: '0.35rem', marginTop: '0.25rem' }}>
                      <span>Total Factura:</span>
                      <strong>${total.toFixed(2)}</strong>
                    </div>
                  </div>
                );
              })()}

              <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid var(--admin-border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, height: '40px' }}>Guardar Cambios</button>
                <button type="button" className="btn-secondary" style={{ flex: 1, height: '40px' }} onClick={() => setIsEditInvoiceModalOpen(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VentasPage;

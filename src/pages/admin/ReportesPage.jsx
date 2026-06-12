import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  TrendingUp, 
  DollarSign, 
  User, 
  Users, 
  Calendar, 
  CreditCard, 
  List, 
  Download, 
  Search, 
  RefreshCw,
  Coins,
  Printer,
  Plus,
  Trash2,
  Edit,
  ShoppingCart
} from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';

const ReportesPage = () => {
  const [activeTab, setActiveTab] = useState('ventas'); // 'ventas', 'cobros', 'caja', 'comisiones', 'creditos', 'cliente'
  const [isLoading, setIsLoading] = useState(true);

  // Raw Database Data
  const [sales, setSales] = useState([]);
  const [payments, setPayments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [credits, setCredits] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [users, setUsers] = useState([]);
  const [clients, setClients] = useState([]);

  // Target & Bonus settings
  const [metaVenta, setMetaVenta] = useState('1000.00');
  const [bonoMeta, setBonoMeta] = useState('50.00');

  // Search filter for credits
  const [creditSearchQuery, setCreditSearchQuery] = useState('');

  // Session products details modal states
  const [selectedSessionProducts, setSelectedSessionProducts] = useState(null);
  const [isSessionProductsModalOpen, setIsSessionProductsModalOpen] = useState(false);
  const [isLoadingSessionProducts, setIsLoadingSessionProducts] = useState(false);
  const [selectedSessionInfo, setSelectedSessionInfo] = useState(null);

  // Abono Modal states
  const [isAbonoModalOpen, setIsAbonoModalOpen] = useState(false);
  const [selectedCreditForAbono, setSelectedCreditForAbono] = useState(null);
  const [abonoAmount, setAbonoAmount] = useState('');
  const [abonoMethod, setAbonoMethod] = useState('efectivo');

  // Edit Invoice Modal states
  const [isEditInvoiceModalOpen, setIsEditInvoiceModalOpen] = useState(false);
  const [selectedInvoiceToEdit, setSelectedInvoiceToEdit] = useState(null);
  const [editInvoiceSubtotal, setEditInvoiceSubtotal] = useState('');
  const [editInvoiceTax, setEditInvoiceTax] = useState('');
  const [editInvoiceTotal, setEditInvoiceTotal] = useState('');
  const [editInvoiceFecha, setEditInvoiceFecha] = useState('');
  const [editInvoiceClienteId, setEditInvoiceClienteId] = useState('');
  const [products, setProducts] = useState([]);
  const [editInvoiceItems, setEditInvoiceItems] = useState([]);
  const [commerceInfo, setCommerceInfo] = useState({
    nombre_comercial: 'FOCA POS',
    logo_url: '',
    ruc: '',
    direccion: '',
    telefono: ''
  });

  // Date and filter inputs
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedUserId, setSelectedUserId] = useState('todos');
  const [selectedClientId, setSelectedClientId] = useState('todos');

  const getEmpresaId = () => {
    return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
  };

  const loadProductsForSession = async (session) => {
    setIsLoadingSessionProducts(true);
    setIsSessionProductsModalOpen(true);
    setSelectedSessionProducts(null);
    setSelectedSessionInfo({
      usuario: session.usuario?.nombre || 'Cajero',
      caja: session.caja?.nombre || 'Caja Principal',
      fecha_apertura: session.fecha_apertura
    });
    try {
      const client = getSupabaseClient();
      if (!client) return;

      const sessSales = sales.filter(sa => 
        sa.creado_en >= session.fecha_apertura && 
        (session.fecha_cierre ? sa.creado_en <= session.fecha_cierre : true) && 
        sa.estado === 'ACTIVA'
      );

      if (sessSales.length === 0) {
        setSelectedSessionProducts([]);
        return;
      }

      const saleIds = sessSales.map(s => s.id);

      const { data: detailsData, error: detailsErr } = await client
        .from('detalle_ventas')
        .select(`
          cantidad,
          precio_unitario,
          subtotal,
          es_caja,
          presentacion,
          producto:productos(nombre, codigo),
          combo:combos(nombre)
        `)
        .in('venta_id', saleIds);

      if (detailsErr) throw detailsErr;

      const grouped = {};
      (detailsData || []).forEach(item => {
        const name = item.producto?.nombre || item.combo?.nombre || (item.presentacion === 'Envase' ? 'Envase Retornable' : 'Articulo General');
        const code = item.producto?.codigo || '-';
        const presentation = item.presentacion || (item.es_caja ? 'Caja' : 'Unidad');
        const key = `${name}_${presentation}`;

        if (!grouped[key]) {
          grouped[key] = {
            nombre: name,
            codigo: code,
            presentacion: presentation,
            cantidad: 0,
            subtotal: 0
          };
        }
        grouped[key].cantidad += parseFloat(item.cantidad) || 0;
        grouped[key].subtotal += parseFloat(item.subtotal) || 0;
      });

      setSelectedSessionProducts(Object.values(grouped));
    } catch (err) {
      console.error(err);
      alert('Error cargando los productos vendidos.');
    } finally {
      setIsLoadingSessionProducts(false);
    }
  };

  const loadData = async () => {
    setIsLoading(true);
    const client = getSupabaseClient();
    if (!client) {
      setIsLoading(false);
      return;
    }

    try {
      const empresa_id = getEmpresaId();

      const [
        { data: salesData },
        { data: paymentsData },
        { data: sessionsData },
        { data: expensesData },
        { data: creditsData },
        { data: commissionsData },
        { data: usersData },
        { data: clientsData },
        { data: productsData },
        configRes,
        empRes
      ] = await Promise.all([
        client.from('ventas').select('*, cliente:clientes(*), usuario:usuarios!usuario_id(nombre)').eq('empresa_id', empresa_id),
        client.from('pagos_credito').select('*, usuario:usuarios!usuario_id(nombre), cuenta_cobrar:cuentas_por_cobrar(*, cliente:clientes(*), venta:ventas(*))').eq('empresa_id', empresa_id),
        client.from('sesiones_caja').select('*, usuario:usuarios!usuario_id(nombre), caja:cajas(nombre)').eq('empresa_id', empresa_id),
        client.from('gastos').select('*').eq('empresa_id', empresa_id),
        client.from('cuentas_por_cobrar').select('*, cliente:clientes(*), venta:ventas(*, usuario:usuarios!usuario_id(nombre))').eq('empresa_id', empresa_id),
        client.from('comisiones').select('*, usuario:usuarios!usuario_id(nombre), venta:ventas(*)').eq('empresa_id', empresa_id),
        client.from('usuarios').select('*').eq('empresa_id', empresa_id),
        client.from('clientes').select('*').eq('empresa_id', empresa_id),
        client.from('productos').select('*').eq('empresa_id', empresa_id),
        client.from('configuraciones_empresa').select('*').eq('empresa_id', empresa_id).maybeSingle(),
        client.from('empresas').select('nombre').eq('id', empresa_id).maybeSingle()
      ]);

      setSales(salesData || []);
      setPayments(paymentsData || []);
      setSessions(sessionsData || []);
      setExpenses(expensesData || []);
      setCredits(creditsData || []);
      setCommissions(commissionsData || []);
      setUsers(usersData || []);
      setClients(clientsData || []);
      setProducts(productsData || []);

      const configData = configRes?.data;
      const empresaData = empRes?.data;
      setCommerceInfo({
        nombre_comercial: configData?.nombre_comercial || empresaData?.nombre || 'FOCA POS',
        logo_url: configData?.logo_url || '',
        ruc: configData?.ruc || '',
        direccion: configData?.direccion || '',
        telefono: configData?.telefono || ''
      });
    } catch (err) {
      console.error('Error loading reports:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrintSale = (venta, detalles) => {
    const isCredit = (venta.metodo_pago_detalles || []).some(p => p.metodo?.toLowerCase() === 'credito') || !!venta.creditRecord;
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

    const dueDateStr = venta.creditRecord?.fecha_vencimiento || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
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

  const handlePrintCreditInvoice = async (credit) => {
    const client = getSupabaseClient();
    if (!client) return;
    try {
      const { data: saleData } = await client
        .from('ventas')
        .select('*, cliente:clientes(*), usuario:usuarios!usuario_id(nombre)')
        .eq('id', credit.venta_id)
        .single();
        
      const { data: detailsData } = await client
        .from('detalle_ventas')
        .select('*, producto:productos(nombre), combo:combos(nombre)')
        .eq('venta_id', credit.venta_id);

      if (saleData) {
        if (!saleData.cliente && credit.cliente) {
          saleData.cliente = credit.cliente;
        }
        if (!saleData.cliente_id && credit.cliente_id) {
          saleData.cliente_id = credit.cliente_id;
        }
        handlePrintSale(saleData, detailsData || []);
      } else {
        alert('No se pudo encontrar la factura asociada.');
      }
    } catch (err) {
      console.error('Error printing credit invoice:', err);
      alert('Error cargando detalles para imprimir.');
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

      // 3. Delete the sale (CASCADE handles details, accounts receivable, payments)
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
      loadData();
    } catch (err) {
      console.error('Error deleting invoice:', err);
      alert('Error al eliminar factura: ' + err.message);
    }
  };

  const handleRegisterAbono = async (e) => {
    e.preventDefault();
    const amount = parseFloat(abonoAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Por favor, ingresa un monto válido a abonar.');
      return;
    }
    if (!selectedCreditForAbono) return;
    if (amount > selectedCreditForAbono.saldo_pendiente) {
      alert('El abono no puede superar el saldo pendiente.');
      return;
    }

    const client = getSupabaseClient();
    if (!client) return;

    try {
      const empresa_id = getEmpresaId();
      const user = JSON.parse(localStorage.getItem('user_session') || '{}');

      // Update credit balance
      const newSaldo = selectedCreditForAbono.saldo_pendiente - amount;
      const { error: updateErr } = await client
        .from('cuentas_por_cobrar')
        .update({ saldo_pendiente: Math.max(0, newSaldo) })
        .eq('id', selectedCreditForAbono.id);

      if (updateErr) throw updateErr;

      // Register payment
      const { error: paymentErr } = await client.from('pagos_credito').insert([{
        empresa_id,
        cuenta_cobrar_id: selectedCreditForAbono.id,
        monto: amount,
        fecha: new Date().toISOString().split('T')[0],
        usuario_id: user.id,
        metodo_pago: abonoMethod
      }]);

      if (paymentErr) throw paymentErr;

      // Register in movements
      await client.from('movimientos_caja').insert([{
        empresa_id,
        usuario_id: user.id,
        tipo: 'ABONO',
        monto: amount,
        observaciones: `Cobro de crédito Factura #${selectedCreditForAbono.venta?.factura_numero || ''} (${abonoMethod.toUpperCase()})`
      }]);

      // Auditoria log
      await client.from('auditoria').insert([{
        empresa_id,
        usuario_id: user.id,
        accion: 'REGISTRO ABONO',
        modulo: 'Créditos',
        registro_afectado: selectedCreditForAbono.id,
        detalle_completo: `Abono de $${amount.toFixed(2)} registrado por ${user.nombre || user.email}. Factura #${selectedCreditForAbono.venta?.factura_numero || ''}. Método: ${abonoMethod}`
      }]);

      alert('Abono registrado con éxito.');
      setIsAbonoModalOpen(false);
      setAbonoAmount('');
      setSelectedCreditForAbono(null);
      loadData();
    } catch (err) {
      console.error('Error registering abono:', err);
      alert('Error al registrar abono: ' + err.message);
    }
  };

  const handleMarkAsPaid = async (credit) => {
    if (!window.confirm(`¿Marcar la factura #${credit.venta?.factura_numero} como PAGADA en su totalidad? Se registrará un abono de $${Number(credit.saldo_pendiente).toFixed(2)}.`)) {
      return;
    }
    const client = getSupabaseClient();
    if (!client) return;

    try {
      const empresa_id = getEmpresaId();
      const user = JSON.parse(localStorage.getItem('user_session') || '{}');
      const amount = Number(credit.saldo_pendiente);

      // Update credit balance to 0
      const { error: updateErr } = await client
        .from('cuentas_por_cobrar')
        .update({ saldo_pendiente: 0 })
        .eq('id', credit.id);

      if (updateErr) throw updateErr;

      // Register payment
      const { error: paymentErr } = await client.from('pagos_credito').insert([{
        empresa_id,
        cuenta_cobrar_id: credit.id,
        monto: amount,
        fecha: new Date().toISOString().split('T')[0],
        usuario_id: user.id,
        metodo_pago: 'efectivo'
      }]);

      if (paymentErr) throw paymentErr;

      // Register in movements
      await client.from('movimientos_caja').insert([{
        empresa_id,
        usuario_id: user.id,
        tipo: 'ABONO',
        monto: amount,
        observaciones: `Cobro total de crédito Factura #${credit.venta?.factura_numero || ''} (EFECTIVO)`
      }]);

      // Auditoria log
      await client.from('auditoria').insert([{
        empresa_id,
        usuario_id: user.id,
        accion: 'MARCAR PAGADO',
        modulo: 'Créditos',
        registro_afectado: credit.id,
        detalle_completo: `Factura #${credit.venta?.factura_numero || ''} marcada como totalmente pagada. Cobrador: ${user.nombre || user.email}`
      }]);

      alert('Factura marcada como pagada con éxito.');
      loadData();
    } catch (err) {
      console.error('Error marking credit as paid:', err);
      alert('Error al marcar como pagado: ' + err.message);
    }
  };

  const [selectedAddProductId, setSelectedAddProductId] = useState('');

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

  const calculateEditTotals = () => {
    const subtotal = editInvoiceItems.reduce((acc, item) => acc + (item.qty * item.price), 0);
    const tax = subtotal * 0.07;
    const total = subtotal + tax;
    return { subtotal, tax, total };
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
      loadData();
    } catch (err) {
      console.error('Error saving invoice detailed edits:', err);
      alert('Error al guardar cambios de la factura: ' + err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter helpers
  const filterByDateRange = (itemDate) => {
    const matchesStart = startDate ? itemDate >= startDate : true;
    const matchesEnd = endDate ? itemDate <= endDate : true;
    return matchesStart && matchesEnd;
  };

  // 1. SALES REPORT (vendedor_id)
  const reportSales = sales.filter(s => {
    const dateOk = filterByDateRange(s.fecha);
    const userOk = selectedUserId === 'todos' || s.usuario_id === selectedUserId;
    return dateOk && userOk;
  });

  const getSalesSummary = () => {
    const active = reportSales.filter(s => s.estado === 'ACTIVA');
    const totalVendido = active.reduce((acc, s) => acc + Number(s.total), 0);
    const contado = active.filter(s => !(s.metodo_pago_detalles || []).some(p => p.metodo?.toLowerCase() === 'credito'));
    const totalContado = contado.reduce((acc, s) => acc + Number(s.total), 0);
    const credito = active.filter(s => (s.metodo_pago_detalles || []).some(p => p.metodo?.toLowerCase() === 'credito'));
    const totalCredito = credito.reduce((acc, s) => acc + Number(s.total), 0);
    const comisionesGeneradas = commissions
      .filter(c => reportSales.some(s => s.id === c.venta_id))
      .reduce((acc, c) => acc + Number(c.comision_generada), 0);

    return { totalVendido, totalContado, totalCredito, comisionesGeneradas, count: reportSales.length };
  };

  const salesSum = getSalesSummary();

  // 2. COBROS REPORT (cobrador_id)
  const reportPayments = payments.filter(p => {
    const dateOk = filterByDateRange(p.fecha);
    const userOk = selectedUserId === 'todos' || p.usuario_id === selectedUserId;
    return dateOk && userOk;
  });

  const getPaymentsSummary = () => {
    const totalCobrado = reportPayments.reduce((acc, p) => acc + Number(p.monto), 0);
    return { totalCobrado, count: reportPayments.length };
  };

  const paymentsSum = getPaymentsSummary();

  // 3. CAJA REPORT
  const reportSessions = sessions.filter(s => {
    const sDate = s.fecha_apertura ? s.fecha_apertura.split('T')[0] : '';
    return filterByDateRange(sDate);
  });

  // 4. COMISIONES Y METAS REPORT (Bonos por Meta)
  // Meta: $1000.00 venta total activa = $50.00 bono
  const getEmployeeCommissionsReport = () => {
    return users.map(user => {
      const uSales = sales.filter(s => s.usuario_id === user.id && s.estado === 'ACTIVA');
      const totalVendido = uSales.reduce((acc, s) => acc + Number(s.total), 0);
      const creditosVendidos = uSales.reduce((acc, s) => {
        const credPay = (s.metodo_pago_detalles || []).find(p => p.metodo?.toLowerCase() === 'credito');
        return acc + (credPay ? Number(credPay.monto) : 0);
      }, 0);

      // Credits collected by this user (cobrador_id)
      const uCobros = payments.filter(p => p.usuario_id === user.id);
      const totalCobrado = uCobros.reduce((acc, p) => acc + Number(p.monto), 0);

      // Commissions generated for sales by this user
      const uComms = commissions.filter(c => c.usuario_id === user.id);
      const comisionGenerada = uComms.reduce((acc, c) => acc + Number(c.comision_generada), 0);

      // Bonos: if total sales > metaVenta, award a bonoMeta bonus
      const bonosObtenidos = totalVendido >= (parseFloat(metaVenta) || 0) ? (parseFloat(bonoMeta) || 0) : 0.00;

      return {
        usuario: user.nombre,
        ventasCount: uSales.length,
        totalVendido,
        creditosVendidos,
        totalCobrado,
        comisionGenerada,
        bonosObtenidos
      };
    });
  };

  const commissionsReport = getEmployeeCommissionsReport();

  // 5. HISTORIAL DE CRÉDITO
  const reportCredits = credits.filter(c => {
    const dateOk = filterByDateRange(c.creado_en ? c.creado_en.split('T')[0] : '');
    const clientOk = selectedClientId === 'todos' || c.cliente_id === selectedClientId;
    
    const query = creditSearchQuery.trim().toLowerCase();
    const matchesSearch = !query ||
      (c.cliente?.nombre || '').toLowerCase().includes(query) ||
      (c.venta?.factura_numero || '').toLowerCase().includes(query);

    return dateOk && clientOk && matchesSearch;
  });

  // 6. CLIENT PANEL DETAILS
  const getClientDetailsReport = () => {
    if (selectedClientId === 'todos') return null;
    const clientCredits = credits.filter(c => c.cliente_id === selectedClientId);
    const clientPayments = payments.filter(p => p.cuenta_cobrar?.cliente_id === selectedClientId);
    
    const saldoPendiente = clientCredits.reduce((acc, c) => acc + Number(c.saldo_pendiente), 0);
    const totalCredito = clientCredits.reduce((acc, c) => acc + Number(c.monto_total), 0);
    const totalAbonado = totalCredito - saldoPendiente;
    
    let ultimoPagoMonto = 0;
    let ultimoPagoFecha = '-';
    if (clientPayments.length > 0) {
      const sorted = [...clientPayments].sort((a,b) => b.creado_en.localeCompare(a.creado_en));
      ultimoPagoMonto = Number(sorted[0].monto);
      ultimoPagoFecha = sorted[0].fecha;
    }

    return {
      saldoPendiente,
      totalCredito,
      totalAbonado,
      ultimoPagoMonto,
      ultimoPagoFecha,
      creditsList: clientCredits,
      paymentsList: clientPayments
    };
  };

  const clientDetail = getClientDetailsReport();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>Reportes de Operaciones, Caja y Auditoría</h1>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--admin-text-muted)' }}>
            Audite e inspeccione ventas, cobros de crédito, turnos de caja y comisiones
          </p>
        </div>
        <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={loadData}>
          <RefreshCw size={16} />
          Actualizar Datos
        </button>
      </div>

      {/* Filter Options */}
      <div className="card" style={{ padding: '1.25rem', border: '1px solid var(--admin-border)', display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'flex-end' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Rango: Desde</label>
          <input 
            type="date" 
            className="form-input" 
            value={startDate} 
            onChange={(e) => setStartDate(e.target.value)}
            style={{ height: '36px', width: '150px' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Hasta</label>
          <input 
            type="date" 
            className="form-input" 
            value={endDate} 
            onChange={(e) => setEndDate(e.target.value)}
            style={{ height: '36px', width: '150px' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Trabajador/Usuario</label>
          <select 
            className="form-input" 
            value={selectedUserId} 
            onChange={(e) => setSelectedUserId(e.target.value)}
            style={{ height: '36px', width: '180px' }}
          >
            <option value="todos">Todos los trabajadores</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.nombre}</option>
            ))}
          </select>
        </div>

        {activeTab === 'cliente' || activeTab === 'creditos' ? (
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>Cliente</label>
            <select 
              className="form-input" 
              value={selectedClientId} 
              onChange={(e) => setSelectedClientId(e.target.value)}
              style={{ height: '36px', width: '200px' }}
            >
              <option value="todos">Todos los clientes</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {/* Tabs Menu */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--admin-border)', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button 
          className={`nav-link ${activeTab === 'ventas' ? 'active' : ''}`} 
          onClick={() => setActiveTab('ventas')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: activeTab === 'ventas' ? '2px solid var(--admin-primary)' : 'none', color: activeTab === 'ventas' ? 'var(--admin-primary)' : 'inherit', fontWeight: 600 }}
        >
          1. Reporte Ventas
        </button>
        <button 
          className={`nav-link ${activeTab === 'cobros' ? 'active' : ''}`} 
          onClick={() => setActiveTab('cobros')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: activeTab === 'cobros' ? '2px solid var(--admin-primary)' : 'none', color: activeTab === 'cobros' ? 'var(--admin-primary)' : 'inherit', fontWeight: 600 }}
        >
          2. Reporte Cobros
        </button>
        <button 
          className={`nav-link ${activeTab === 'caja' ? 'active' : ''}`} 
          onClick={() => setActiveTab('caja')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: activeTab === 'caja' ? '2px solid var(--admin-primary)' : 'none', color: activeTab === 'caja' ? 'var(--admin-primary)' : 'inherit', fontWeight: 600 }}
        >
          3. Reporte Caja
        </button>
        <button 
          className={`nav-link ${activeTab === 'comisiones' ? 'active' : ''}`} 
          onClick={() => setActiveTab('comisiones')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: activeTab === 'comisiones' ? '2px solid var(--admin-primary)' : 'none', color: activeTab === 'comisiones' ? 'var(--admin-primary)' : 'inherit', fontWeight: 600 }}
        >
          4. Comisiones y Metas
        </button>
        <button 
          className={`nav-link ${activeTab === 'creditos' ? 'active' : ''}`} 
          onClick={() => setActiveTab('creditos')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: activeTab === 'creditos' ? '2px solid var(--admin-primary)' : 'none', color: activeTab === 'creditos' ? 'var(--admin-primary)' : 'inherit', fontWeight: 600 }}
        >
          5. Historial de Créditos
        </button>
        <button 
          className={`nav-link ${activeTab === 'cliente' ? 'active' : ''}`} 
          onClick={() => setActiveTab('cliente')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: activeTab === 'cliente' ? '2px solid var(--admin-primary)' : 'none', color: activeTab === 'cliente' ? 'var(--admin-primary)' : 'inherit', fontWeight: 600 }}
        >
          6. Panel de Cliente
        </button>
      </div>

      {/* Tab Panels */}
      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>Cargando datos del reporte...</div>
      ) : (
        <div className="card" style={{ padding: '1.5rem', border: '1px solid var(--admin-border)' }}>
          
          {/* TAB 1: VENTAS */}
          {activeTab === 'ventas' && (
            <div>
              <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Resumen de Ventas Realizadas (Filtro por Vendedor)</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Total Facturado</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>${salesSum.totalVendido.toFixed(2)}</div>
                </div>
                <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Ventas de Contado</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', color: 'var(--admin-success)' }}>${salesSum.totalContado.toFixed(2)}</div>
                </div>
                <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Ventas a Crédito</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', color: 'var(--admin-primary)' }}>${salesSum.totalCredito.toFixed(2)}</div>
                </div>
                <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Comisiones Generadas</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>${salesSum.comisionesGeneradas.toFixed(2)}</div>
                </div>
              </div>

              <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Factura</th>
                    <th>Fecha</th>
                    <th>Vendedor</th>
                    <th>Cliente</th>
                    <th>Tipo Venta</th>
                    <th>Total</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {reportSales.length === 0 ? (
                    <tr><td colSpan="7" style={{ textAlign: 'center' }}>No hay ventas registradas en este período.</td></tr>
                  ) : (
                    reportSales.map(s => {
                      const isCred = (s.metodo_pago_detalles || []).some(p => p.metodo?.toLowerCase() === 'credito');
                      return (
                        <tr key={s.id}>
                          <td style={{ fontWeight: 600 }}>{s.factura_numero}</td>
                          <td>{s.fecha}</td>
                          <td>{s.usuario?.nombre || 'Desconocido'}</td>
                          <td>{s.cliente?.nombre || 'Consumidor Final'}</td>
                          <td>{isCred ? 'Crédito' : 'Contado'}</td>
                          <td style={{ fontWeight: 700 }}>${Number(s.total).toFixed(2)}</td>
                          <td>
                            <span className={`status-badge status-${s.estado === 'ACTIVA' ? 'activo' : 'inactivo'}`}>
                              {s.estado}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              </div>
            </div>
          )}

          {/* TAB 2: COBROS */}
          {activeTab === 'cobros' && (
            <div>
              <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Resumen de Créditos Cobrados (Abonos) (Filtro por Cobrador)</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1.5rem', maxWidth: '500px' }}>
                <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Monto Total Cobrado</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem', color: 'var(--admin-primary)' }}>${paymentsSum.totalCobrado.toFixed(2)}</div>
                </div>
                <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Cantidad Transacciones</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>{paymentsSum.count}</div>
                </div>
              </div>

              <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Factura Afectada</th>
                    <th>Cobrador</th>
                    <th>Cliente</th>
                    <th>Método de Pago</th>
                    <th>Monto Cobrado</th>
                  </tr>
                </thead>
                <tbody>
                  {reportPayments.length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center' }}>No hay abonos registrados en este período.</td></tr>
                  ) : (
                    reportPayments.map(p => (
                      <tr key={p.id}>
                        <td>{p.fecha}</td>
                        <td style={{ fontWeight: 600 }}>#{p.cuenta_cobrar?.venta?.factura_numero || 'N/A'}</td>
                        <td>{p.usuario?.nombre || 'Cobrador'}</td>
                        <td>{p.cuenta_cobrar?.cliente?.nombre || 'Desconocido'}</td>
                        <td>{p.metodo_pago?.toUpperCase() || 'EFECTIVO'}</td>
                        <td style={{ fontWeight: 700, color: '#047857' }}>${Number(p.monto).toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              </div>
            </div>
          )}

          {/* TAB 3: CAJA */}
          {activeTab === 'caja' && (
            <div>
              <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Auditoría de Sesiones y Cajas</h3>
              <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Usuario/Cajero</th>
                    <th>Caja</th>
                    <th>Fecha Apertura</th>
                    <th>Base Apertura</th>
                    <th>Ventas Contado</th>
                    <th>Cobros (Crédito)</th>
                    <th>Gastos</th>
                    <th>Esperado</th>
                    <th>Contado Físico</th>
                    <th>Diferencia</th>
                    <th>Estado</th>
                    <th style={{ textAlign: 'center' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {reportSessions.length === 0 ? (
                    <tr><td colSpan="12" style={{ textAlign: 'center' }}>No hay sesiones registradas en este período.</td></tr>
                  ) : (
                    reportSessions.map(s => {
                      // Compute shift stats on the fly
                      const sessSales = sales.filter(sa => sa.creado_en >= s.fecha_apertura && (s.fecha_cierre ? sa.creado_en <= s.fecha_cierre : true) && sa.estado === 'ACTIVA');
                      
                      let cashSales = 0;
                      sessSales.forEach(sa => {
                        if (Array.isArray(sa.metodo_pago_detalles)) {
                           const cashP = sa.metodo_pago_detalles.find(pay => pay.metodo?.toLowerCase() === 'efectivo');
                           if (cashP) cashSales += Number(cashP.monto);
                        } else {
                           cashSales += Number(sa.total);
                        }
                      });

                      const sessPayments = payments.filter(pa => pa.sesion_id === s.id);
                      const cashAbonos = sessPayments
                        .filter(pa => (pa.metodo_pago || 'efectivo').toLowerCase() === 'efectivo')
                        .reduce((acc, pa) => acc + Number(pa.monto), 0);

                      const sessExpenses = expenses.filter(ex => ex.sesion_id === s.id);
                      const totalGastos = sessExpenses.reduce((acc, ex) => acc + Number(ex.monto), 0);

                      const expected = s.monto_apertura + cashSales + cashAbonos - totalGastos;
                      const physical = s.monto_efectivo_contado !== null ? s.monto_efectivo_contado : 0;
                      const diff = s.diferencia !== null ? s.diferencia : (physical - expected);

                      return (
                        <tr key={s.id}>
                          <td style={{ fontWeight: 600 }}>{s.usuario?.nombre || 'Cajero'}</td>
                          <td>{s.caja?.nombre || 'Caja Principal'}</td>
                          <td style={{ fontSize: '0.8rem' }}>{new Date(s.fecha_apertura).toLocaleString('es-PA')}</td>
                          <td>${s.monto_apertura.toFixed(2)}</td>
                          <td>${cashSales.toFixed(2)}</td>
                          <td style={{ color: '#047857' }}>${cashAbonos.toFixed(2)}</td>
                          <td style={{ color: 'var(--admin-danger)' }}>-${totalGastos.toFixed(2)}</td>
                          <td>${expected.toFixed(2)}</td>
                          <td style={{ fontWeight: 700 }}>{s.monto_efectivo_contado !== null ? `$${s.monto_efectivo_contado.toFixed(2)}` : '-'}</td>
                          <td style={{ 
                            color: diff === 0 ? 'var(--admin-success)' : diff > 0 ? 'var(--admin-primary)' : 'var(--admin-danger)',
                            fontWeight: 600
                          }}>
                            {s.diferencia !== null ? `$${s.diferencia.toFixed(2)}` : '-'}
                          </td>
                          <td>
                            <span className={`status-badge status-${s.estado === 'ABIERTA' ? 'activo' : 'inactivo'}`}>
                              {s.estado}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button 
                              className="btn-secondary" 
                              style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                              onClick={() => loadProductsForSession(s)}
                            >
                              <ShoppingCart size={13} />
                              Ver Productos
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              </div>
            </div>
          )}

          {/* TAB 4: COMISIONES */}
          {activeTab === 'comisiones' && (
            <div>
              <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Comisiones Generadas y Bonos por Meta</h3>
              
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem', padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem', backgroundColor: 'rgba(0,0,0,0.01)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Meta de Ventas (USD) para Bono:</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={metaVenta}
                    onChange={(e) => setMetaVenta(e.target.value)}
                    style={{ width: '150px', height: '36px' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Monto del Bono (USD):</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={bonoMeta}
                    onChange={(e) => setBonoMeta(e.target.value)}
                    style={{ width: '150px', height: '36px' }}
                  />
                </div>
              </div>

              <p style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)', marginBottom: '1rem' }}>
                Nota: La meta del mes para bono adicional es de <strong>${(parseFloat(metaVenta) || 0).toFixed(2)}</strong> facturados en ventas activas (Bono: ${(parseFloat(bonoMeta) || 0).toFixed(2)})
              </p>
              
              <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Trabajador / Vendedor</th>
                    <th>Ventas Realizadas</th>
                    <th>Monto Total Vendido</th>
                    <th>Monto Créditos Emitidos</th>
                    <th>Abonos Recibidos (Caja)</th>
                    <th>Comisión Generada</th>
                    <th>Bono por Meta (Ventas)</th>
                    <th>Total a Recibir</th>
                  </tr>
                </thead>
                <tbody>
                  {commissionsReport.map((row, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 700 }}>{row.usuario}</td>
                      <td>{row.ventasCount} venta(s)</td>
                      <td style={{ fontWeight: 600 }}>${row.totalVendido.toFixed(2)}</td>
                      <td style={{ color: 'var(--admin-primary)' }}>${row.creditosVendidos.toFixed(2)}</td>
                      <td style={{ color: '#047857' }}>${row.totalCobrado.toFixed(2)}</td>
                      <td style={{ fontWeight: 700 }}>${row.comisionGenerada.toFixed(2)}</td>
                      <td style={{ color: row.bonosObtenidos > 0 ? 'var(--admin-success)' : 'inherit', fontWeight: 600 }}>
                        ${row.bonosObtenidos.toFixed(2)} {row.bonosObtenidos > 0 ? '🏆' : ''}
                      </td>
                      <td style={{ fontWeight: 800, color: 'var(--admin-primary)', fontSize: '1.05rem' }}>
                        ${(row.comisionGenerada + row.bonosObtenidos).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}

          {/* TAB 5: HISTORIAL CRÉDITOS */}
          {activeTab === 'creditos' && (
            <div>
              <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Historial General de Cuentas por Cobrar y Abonos</h3>
              
              <div style={{ marginBottom: '1rem', position: 'relative', maxWidth: '350px' }}>
                <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Buscar por cliente o factura..."
                  value={creditSearchQuery}
                  onChange={(e) => setCreditSearchQuery(e.target.value)}
                  style={{ paddingLeft: '2.25rem', height: '36px' }}
                />
              </div>

              <div className="table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Factura</th>
                    <th>Cliente</th>
                    <th>Fecha Crédito</th>
                    <th>Monto Original</th>
                    <th>Saldo Pendiente</th>
                    <th>Vendedor Original</th>
                    <th>Último Abono</th>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {reportCredits.length === 0 ? (
                    <tr><td colSpan="8" style={{ textAlign: 'center' }}>No hay cuentas de crédito en este período.</td></tr>
                  ) : (
                    reportCredits.map(c => {
                      const cPayments = payments.filter(p => p.cuenta_cobrar_id === c.id);
                      let lastPayInfo = 'Ninguno';
                      if (cPayments.length > 0) {
                        const sorted = [...cPayments].sort((a,b) => b.creado_en.localeCompare(a.creado_en));
                        lastPayInfo = `$${sorted[0].monto.toFixed(2)} (${sorted[0].metodo_pago?.toUpperCase() || 'EFECTIVO'}) el ${sorted[0].fecha} por ${sorted[0].usuario?.nombre || 'Cajero'}`;
                      }

                      return (
                        <tr key={c.id}>
                          <td style={{ fontWeight: 600 }}>#{c.venta?.factura_numero || 'N/A'}</td>
                          <td>{c.cliente?.nombre || <span style={{ color: 'var(--admin-danger)', fontWeight: 600 }}>⚠️ Sin Cliente</span>}</td>
                          <td>{c.creado_en ? c.creado_en.split('T')[0] : '-'}</td>
                          <td>${Number(c.monto_total).toFixed(2)}</td>
                          <td style={{ fontWeight: 700, color: c.saldo_pendiente > 0 ? 'var(--admin-danger)' : 'var(--admin-success)' }}>
                            ${Number(c.saldo_pendiente).toFixed(2)}
                          </td>
                          <td>{c.venta?.usuario?.nombre || 'Desconocido'}</td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>{lastPayInfo}</td>
                          <td>
                            <div className="action-buttons" style={{ justifyContent: 'flex-end', gap: '0.35rem' }}>
                              <button className="btn-icon" onClick={() => handlePrintCreditInvoice(c)} title="Imprimir Factura">
                                <Printer size={16} />
                              </button>
                              {c.saldo_pendiente > 0 && (
                                <>
                                  <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }} onClick={() => { setSelectedCreditForAbono(c); setAbonoAmount(''); setIsAbonoModalOpen(true); }}>
                                    <Plus size={12} />
                                    Abonar
                                  </button>
                                  <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem', backgroundColor: '#e6fffa', color: '#006655', border: '1px solid #b2f5ea' }} onClick={() => handleMarkAsPaid(c)}>
                                    Pagado
                                  </button>
                                </>
                              )}
                              <button className="btn-icon" onClick={() => handleOpenEditModal(c)} title="Editar Factura">
                                <Edit size={16} />
                              </button>
                              <button className="btn-icon delete" onClick={() => handleDeleteInvoice(c.venta_id)} title="Eliminar Factura">
                                <Trash2 size={16} />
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
          )}

          {/* TAB 6: PANEL DE CLIENTE */}
          {activeTab === 'cliente' && (
            <div>
              <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: 600 }}>Estado de Cuenta y Ficha de Cliente</h3>
              
              {selectedClientId === 'todos' ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>
                  Por favor, seleccione un cliente en el panel superior de filtros para ver su ficha técnica e historial de pagos.
                </div>
              ) : clientDetail ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  
                  {/* Client mini KPIs */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
                    <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Total Límite de Crédito</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 700, marginTop: '0.25rem' }}>${clientDetail.totalCredito.toFixed(2)}</div>
                    </div>
                    <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Total Abonado</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 700, marginTop: '0.25rem', color: 'var(--admin-success)' }}>${clientDetail.totalAbonado.toFixed(2)}</div>
                    </div>
                    <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Saldo Pendiente Actual</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 700, marginTop: '0.25rem', color: 'var(--admin-danger)' }}>${clientDetail.saldoPendiente.toFixed(2)}</div>
                    </div>
                    <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Último Pago Registrado</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 700, marginTop: '0.25rem' }}>
                        {clientDetail.ultimoPagoMonto > 0 ? `$${clientDetail.ultimoPagoMonto.toFixed(2)}` : '-'}
                      </div>
                      {clientDetail.ultimoPagoMonto > 0 && <span style={{ fontSize: '0.7rem', color: 'var(--admin-text-muted)' }}>el {clientDetail.ultimoPagoFecha}</span>}
                    </div>
                  </div>

                  {/* Pending invoices list */}
                  <div>
                    <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem', fontWeight: 600 }}>Créditos Pendientes del Cliente</h4>
                    <div className="table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Factura</th>
                          <th>Fecha Compra</th>
                          <th>Monto Total Original</th>
                          <th>Saldo Pendiente</th>
                          <th>Vendedor</th>
                          <th>Fecha Vencimiento</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clientDetail.creditsList.length === 0 ? (
                          <tr><td colSpan="6" style={{ textAlign: 'center' }}>No hay facturas pendientes para este cliente.</td></tr>
                        ) : (
                          clientDetail.creditsList.map(c => (
                            <tr key={c.id}>
                              <td style={{ fontWeight: 600 }}>#{c.venta?.factura_numero || 'N/A'}</td>
                              <td>{c.creado_en ? c.creado_en.split('T')[0] : '-'}</td>
                              <td>${Number(c.monto_total).toFixed(2)}</td>
                              <td style={{ fontWeight: 700, color: c.saldo_pendiente > 0 ? 'var(--admin-danger)' : 'var(--admin-success)' }}>${Number(c.saldo_pendiente).toFixed(2)}</td>
                              <td>{c.venta?.usuario?.nombre || 'Desconocido'}</td>
                              <td style={{ color: new Date(c.fecha_vencimiento) < new Date() && c.saldo_pendiente > 0 ? 'var(--admin-danger)' : 'inherit' }}>
                                {c.fecha_vencimiento}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                    </div>
                  </div>

                  {/* Payment history list */}
                  <div>
                    <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem', fontWeight: 600 }}>Historial de Abonos Recibidos</h4>
                    <div className="table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Fecha Cobro</th>
                          <th>Factura Abonada</th>
                          <th>Monto Abonado</th>
                          <th>Método de Pago</th>
                          <th>Cobrado por (Trabajador)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clientDetail.paymentsList.length === 0 ? (
                          <tr><td colSpan="5" style={{ textAlign: 'center' }}>No hay historial de abonos para este cliente.</td></tr>
                        ) : (
                          clientDetail.paymentsList.map(p => (
                            <tr key={p.id}>
                              <td>{p.fecha} {new Date(p.creado_en).toLocaleTimeString()}</td>
                              <td style={{ fontWeight: 600 }}>#{p.cuenta_cobrar?.venta?.factura_numero || 'N/A'}</td>
                              <td style={{ fontWeight: 700, color: '#047857' }}>${Number(p.monto).toFixed(2)}</td>
                              <td>{p.metodo_pago?.toUpperCase() || 'EFECTIVO'}</td>
                              <td>{p.usuario?.nombre || 'Cajero'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                    </div>
                  </div>

                </div>
              ) : null}

            </div>
          )}

        </div>
      )}

      {isAbonoModalOpen && selectedCreditForAbono && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="card" style={{ width: '90%', maxWidth: '400px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Registrar Abono</h3>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Factura:</strong> #{selectedCreditForAbono.venta?.factura_numero || 'N/A'}<br />
              <strong>Cliente:</strong> {selectedCreditForAbono.cliente?.nombre}<br />
              <strong>Saldo Pendiente:</strong> ${Number(selectedCreditForAbono.saldo_pendiente).toFixed(2)}
            </p>
            <form onSubmit={handleRegisterAbono} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Monto a Abonar (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  value={abonoAmount}
                  onChange={(e) => setAbonoAmount(e.target.value)}
                  max={selectedCreditForAbono.saldo_pendiente}
                  required
                  style={{ width: '100%', height: '36px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Método de Pago</label>
                <select
                  className="form-input"
                  value={abonoMethod}
                  onChange={(e) => setAbonoMethod(e.target.value)}
                  style={{ width: '100%', height: '36px' }}
                >
                  <option value="efectivo">Efectivo</option>
                  <option value="yappy">Yappy</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="tarjeta">Tarjeta</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>Registrar Abono</button>
                <button type="button" className="btn-secondary" onClick={() => setIsAbonoModalOpen(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEditInvoiceModalOpen && selectedInvoiceToEdit && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="card" style={{ width: '95%', maxWidth: '600px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Editar Factura de Crédito Detallada</h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>
              Factura: #{selectedInvoiceToEdit.venta?.factura_numero || 'N/A'}
            </p>
            
            <form onSubmit={handleSaveEditInvoice} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Cliente</label>
                  <select
                    className="form-input"
                    value={editInvoiceClienteId}
                    onChange={(e) => setEditInvoiceClienteId(e.target.value)}
                    required
                    style={{ width: '100%', height: '36px' }}
                  >
                    <option value="">-- Seleccione Cliente --</option>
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
                      <span>ITBMS (7%):</span>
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

      {isSessionProductsModalOpen && selectedSessionInfo && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="card" style={{ width: '95%', maxWidth: '650px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--admin-border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Artículos Vendidos en el Turno</h3>
              <button className="modal-close" onClick={() => setIsSessionProductsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.25rem' }}>×</button>
            </div>
            
            <div style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)', display: 'flex', flexWrap: 'wrap', gap: '1rem', backgroundColor: '#f9fafb', padding: '0.75rem', borderRadius: '0.35rem' }}>
              <div><strong>Cajero:</strong> {selectedSessionInfo.usuario}</div>
              <div><strong>Caja:</strong> {selectedSessionInfo.caja}</div>
              <div><strong>Inicio Turno:</strong> {new Date(selectedSessionInfo.fecha_apertura).toLocaleString('es-PA')}</div>
            </div>

            {isLoadingSessionProducts ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>Cargando artículos...</div>
            ) : !selectedSessionProducts || selectedSessionProducts.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--admin-text-muted)' }}>No se vendieron productos en este turno.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Producto</th>
                      <th>Presentación</th>
                      <th style={{ textAlign: 'center' }}>Cant. Vendida</th>
                      <th style={{ textAlign: 'right' }}>Total Ventas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSessionProducts.map((p, idx) => (
                      <tr key={idx}>
                        <td style={{ fontFamily: 'monospace' }}>{p.codigo}</td>
                        <td style={{ fontWeight: 600 }}>{p.nombre}</td>
                        <td>{p.presentacion}</td>
                        <td style={{ textAlign: 'center', fontWeight: 700 }}>{p.cantidad}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--admin-primary)' }}>${p.subtotal.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button type="button" className="btn-secondary" style={{ width: '120px' }} onClick={() => setIsSessionProductsModalOpen(false)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ReportesPage;

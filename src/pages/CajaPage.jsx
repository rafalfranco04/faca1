import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Trash2, CreditCard, ChevronRight, X, Package, Layers, Info, Settings, Plus, Printer, Download, FileText, Edit, Star } from 'lucide-react';
import { fetchProductos, fetchCombos, fetchCategorias, uploadProductImage } from '../services/supabaseProducts';
import { getSupabaseClient } from '../lib/supabase';

const getClient = () => {
  return getSupabaseClient();
};

const getEmpresaId = () => {
  return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
};

const CajaPage = () => {
  const navigate = useNavigate();

  // State
  const [productos, setProductos] = useState([]);
  const [combos, setCombos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('pos_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [discountType, setDiscountType] = useState('porcentaje'); // 'porcentaje' | 'monto'
  const [discountValue, setDiscountValue] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  // Cash Session State
  const [cajaSesion, setCajaSesion] = useState(() => {
    const saved = localStorage.getItem('caja_sesion');
    return saved ? JSON.parse(saved) : null;
  });

  // Modal control states
  const [presModalProduct, setPresModalProduct] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [activeOptionTab, setActiveOptionTab] = useState('abrir_caja');

  // Envase Modal States
  const [envaseModalProduct, setEnvaseModalProduct] = useState(null);
  const [envaseModalStep, setEnvaseModalStep] = useState('pregunta'); // 'pregunta' | 'opciones' | 'registro_cliente' | 'buscar_cliente'
  const [envaseSelectedPresentation, setEnvaseSelectedPresentation] = useState(null);
  const [envasesPendientesCliente, setEnvasesPendientesCliente] = useState([]);
  const [envaseClientSearch, setEnvaseClientSearch] = useState('');
  
  const [quickClientNombre, setQuickClientNombre] = useState('');
  const [quickClientTelefono, setQuickClientTelefono] = useState('');
  const [quickClientCedula, setQuickClientCedula] = useState('');
  const [isSavingQuickClient, setIsSavingQuickClient] = useState(false);

  // Forms and actions states
  const [aperturaMonto, setAperturaMonto] = useState('100.00');
  const [gastoMonto, setGastoMonto] = useState('');
  const [gastoMotivo, setGastoMotivo] = useState('');
  const [newClient, setNewClient] = useState({ nombre: '', telefono: '', cedula: '', direccion: '' });
  
  // Pending sales queue (Ventas en espera)
  const [ventasEspera, setVentasEspera] = useState(() => {
    const saved = localStorage.getItem('ventas_espera');
    return saved ? JSON.parse(saved) : [];
  });
  const [esperaRef, setEsperaRef] = useState('');

  // Shift logs states
  const [shiftSales, setShiftSales] = useState([]);
  const [shiftExpenses, setShiftExpenses] = useState([]);
  const [shiftCredits, setShiftCredits] = useState([]);
  const [shiftAbonos, setShiftAbonos] = useState([]);
  const [invoiceAbonoMethodMap, setInvoiceAbonoMethodMap] = useState({});
  const [selectedCreditClient, setSelectedCreditClient] = useState(null);
  const [abonoMonto, setAbonoMonto] = useState('');

  const [printTarget, setPrintTarget] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printFormat, setPrintFormat] = useState('80mm');
  const [printStatementTarget, setPrintStatementTarget] = useState(null);
  const [invoiceAbonoMap, setInvoiceAbonoMap] = useState({});
  const [editingClient, setEditingClient] = useState(null);
  const [creditSearchTerm, setCreditSearchTerm] = useState('');
  const [ventasSearchTerm, setVentasSearchTerm] = useState('');
  const [facturasSearchTerm, setFacturasSearchTerm] = useState('');
  const [selectedEnvasesClient, setSelectedEnvasesClient] = useState('');
  const [clientLoans, setClientLoans] = useState([]);
  const [returningLoan, setReturningLoan] = useState(null);
  const [devolucionQty, setDevolucionQty] = useState('');
  const [envaseSearchTerm, setEnvaseSearchTerm] = useState('');
  const [globalEnvaseStats, setGlobalEnvaseStats] = useState({
    prestados: 0,
    devueltos: 0,
    vendidos: 0,
    pendientes: 0
  });
  // Cierre de caja assistant states
  const [cierreStep, setCierreStep] = useState(1);
  const [coinCounts, setCoinCounts] = useState({ '0.01': '', '0.05': '', '0.10': '', '0.25': '', '0.50': '', '1.00': '' });
  const [billCounts, setBillCounts] = useState({ '1': '', '5': '', '10': '', '20': '', '50': '', '100': '' });
  const [cierreReport, setCierreReport] = useState(null);
  const [editingVentaId, setEditingVentaId] = useState(null);
  const [editingVentaNumber, setEditingVentaNumber] = useState(null);

  // Submission / Loading states to prevent double click
  const [isSubmittingCheckout, setIsSubmittingCheckout] = useState(false);
  const [isSubmittingApertura, setIsSubmittingApertura] = useState(false);
  const [isSubmittingGasto, setIsSubmittingGasto] = useState(false);
  const [isSubmittingClient, setIsSubmittingClient] = useState(false);
  const [isSubmittingConfig, setIsSubmittingConfig] = useState(false);
  const [isSubmittingPromo, setIsSubmittingPromo] = useState(false);
  const [isSubmittingAbono, setIsSubmittingAbono] = useState(false);

  // Checkout payment methods
  const [paymentMethods, setPaymentMethods] = useState({
    efectivo: '',
    yappy: '',
    transferencia: '',
    tarjeta: '',
    credito: ''
  });
  const [selectedCheckoutClient, setSelectedCheckoutClient] = useState('');
  const [selectedCheckoutMethod, setSelectedCheckoutMethod] = useState('efectivo');
  const [clientes, setClientes] = useState([]);

  // Customer Display config & state
  const [displayConfig, setDisplayConfig] = useState({
    activo: true,
    mostrar_promos: true,
    tiempo_agradecimiento: 10,
    tiempo_rotacion_promos: 10,
    logo_url: '',
    yappy_qr_url: '',
    transferencia_banco: '',
    transferencia_titular: '',
    transferencia_cuenta: '',
    transferencia_tipo: '',
    nombre_comercial: '',
    ruc: '',
    direccion: '',
    telefono: '',
    nombre_empresa: ''
  });
  const [isAgradecimiento, setIsAgradecimiento] = useState(false);
  const [promocionesDisplay, setPromocionesDisplay] = useState([]);
  const [newPromo, setNewPromo] = useState({ titulo: '', descripcion: '', imagen_url: '', etiqueta: 'OFERTA EXCLUSIVA' });

  // Favorites state
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pos_favorites') || '[]');
    } catch (e) {
      return [];
    }
  });
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(true);

  useEffect(() => {
    localStorage.setItem('pos_cart', JSON.stringify(cart));
  }, [cart]);

  const toggleFavorite = (id) => {
    setFavorites(prev => {
      const updated = prev.includes(id) ? prev.filter(fId => fId !== id) : [...prev, id];
      localStorage.setItem('pos_favorites', JSON.stringify(updated));
      return updated;
    });
  };

  // Popular items
  const quickItems = [
    { label: '💧 Agua', keyword: 'agua' },
    { label: '🥤 Soda', keyword: 'soda' },
    { label: '❄️ Hielo', keyword: 'hielo' },
    { label: '🍞 Pan', keyword: 'pan' },
    { label: '🍺 Cerveza', keyword: 'cerveza' }
  ];

  const loadEnvaseStats = async () => {
    const client = getClient();
    if (!client) return;
    try {
      const { data: prestadosData } = await client.from('envases_prestados').select('cantidad_envases, cantidad_devuelta');
      const { data: vendidosData } = await client.from('movimientos_envases').select('cantidad').eq('tipo_movimiento', 'ENVASE_VENDIDO');

      const totalPrestados = (prestadosData || []).reduce((sum, item) => sum + parseFloat(item.cantidad_envases || 0), 0);
      const totalDevueltos = (prestadosData || []).reduce((sum, item) => sum + parseFloat(item.cantidad_devuelta || 0), 0);
      const totalVendidos = (vendidosData || []).reduce((sum, item) => sum + parseFloat(item.cantidad || 0), 0);
      
      setGlobalEnvaseStats({
        prestados: totalPrestados,
        devueltos: totalDevueltos,
        vendidos: totalVendidos,
        pendientes: totalPrestados - totalDevueltos
      });
    } catch (err) {
      console.error('Error al cargar estadísticas de envases:', err);
    }
  };

  const loadClientLoans = async (clientId) => {
    if (!clientId) {
      setClientLoans([]);
      return;
    }
    const client = getClient();
    if (!client) return;
    try {
      const { data, error } = await client
        .from('envases_prestados')
        .select(`
          *,
          producto:productos(nombre, codigo)
        `)
        .eq('cliente_id', clientId)
        .order('fecha_prestamo', { ascending: false });
      if (error) throw error;
      setClientLoans(data || []);
    } catch (err) {
      console.error('Error al cargar préstamos del cliente:', err);
    }
  };

  const handleRegisterDevolucion = async (e) => {
    e.preventDefault();
    if (!returningLoan || !devolucionQty) return;
    const qty = parseFloat(devolucionQty);
    if (isNaN(qty) || qty <= 0) {
      alert('Por favor ingrese una cantidad válida a devolver.');
      return;
    }

    const maxDevolver = parseFloat(returningLoan.cantidad_envases) - parseFloat(returningLoan.cantidad_devuelta || 0);
    if (qty > maxDevolver) {
      alert(`La cantidad a devolver no puede superar la cantidad pendiente (${maxDevolver}).`);
      return;
    }

    const client = getClient();
    if (!client) return;

    try {
      const user = JSON.parse(localStorage.getItem('user_session'));
      const newDevuelta = parseFloat(returningLoan.cantidad_devuelta || 0) + qty;
      const esTotal = newDevuelta >= parseFloat(returningLoan.cantidad_envases);
      
      const { error: updateErr } = await client
        .from('envases_prestados')
        .update({
          cantidad_devuelta: newDevuelta,
          estado: esTotal ? 'devuelto' : 'parcialmente_devuelto',
          fecha_devolucion: esTotal ? new Date().toISOString().split('T')[0] : null
        })
        .eq('id', returningLoan.id);

      if (updateErr) throw updateErr;

      const { error: logErr } = await client.from('movimientos_envases').insert([{
        empresa_id: getEmpresaId(),
        cliente_id: selectedEnvasesClient,
        producto_id: returningLoan.producto_id,
        tipo_movimiento: 'DEVOLUCION_ENVASE',
        cantidad: qty,
        usuario_id: user.id,
        notas: `Devolución de envases prestados. Venta Ref ID: ${returningLoan.venta_id || 'N/A'}`
      }]);

      if (logErr) throw logErr;

      alert('Devolución registrada con éxito.');
      setReturningLoan(null);
      setDevolucionQty('');
      loadClientLoans(selectedEnvasesClient);
      loadEnvaseStats();
    } catch (err) {
      console.error('Error al registrar devolución de envases:', err);
      alert('Error registrando devolución.');
    }
  };

  useEffect(() => {
    loadClientLoans(selectedEnvasesClient);
  }, [selectedEnvasesClient]);

  const loadPromocionesDisplay = async () => {
    const client = getClient();
    if (!client) return;
    try {
      const { data } = await client
        .from('promociones_display')
        .select('*')
        .eq('empresa_id', getEmpresaId());
      setPromocionesDisplay(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  // Load Initial Data
  const loadData = async () => {
    setIsLoading(true);
    try {
      await loadPromocionesDisplay();
      await loadEnvaseStats();
      const [prodsData, combosData, catsData] = await Promise.all([
        fetchProductos(),
        fetchCombos(),
        fetchCategorias()
      ]);
      setProductos(prodsData || []);
      setCombos(combosData || []);
      setCategorias(catsData || []);

      const client = getClient();
      if (client) {
        const { data: clientsData } = await client
          .from('clientes')
          .select('*')
          .eq('empresa_id', getEmpresaId());
        setClientes(clientsData || []);

        const [configRes, empresaRes] = await Promise.all([
          client.from('configuraciones_empresa').select('*').eq('empresa_id', getEmpresaId()).maybeSingle(),
          client.from('empresas').select('nombre').eq('id', getEmpresaId()).maybeSingle()
        ]);

        const configData = configRes.data;
        const empresaData = empresaRes.data;

        if (configData || empresaData) {
          setDisplayConfig({
            activo: configData?.cliente_display_activo ?? true,
            mostrar_promos: configData?.cliente_display_mostrar_promos ?? true,
            tiempo_agradecimiento: configData?.cliente_display_tiempo_agradecimiento ?? 10,
            tiempo_rotacion_promos: configData?.cliente_display_tiempo_rotacion_promos ?? 10,
            logo_url: configData?.logo_url || '',
            yappy_qr_url: configData?.yappy_qr_url || '',
            transferencia_banco: configData?.transferencia_banco || '',
            transferencia_titular: configData?.transferencia_titular || '',
            transferencia_cuenta: configData?.transferencia_cuenta || '',
            transferencia_tipo: configData?.transferencia_tipo || '',
            nombre_comercial: configData?.nombre_comercial || '',
            ruc: configData?.ruc || '',
            direccion: configData?.direccion || '',
            telefono: configData?.telefono || '',
            nombre_empresa: empresaData?.nombre || 'FOCA POS'
          });
        }
      }

      if (cajaSesion) {
        await loadShiftDetails(cajaSesion.id);
      }
    } catch (error) {
      console.error('Error loading POS data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPendingEnvases = async (clienteId) => {
    if (!clienteId) {
      setEnvasesPendientesCliente([]);
      return;
    }
    const client = getClient();
    if (!client) return;
    try {
      const { data, error } = await client
        .from('envases_prestados')
        .select(`
          id,
          cantidad_envases,
          cantidad_devuelta,
          producto:productos(nombre)
        `)
        .eq('cliente_id', clienteId)
        .eq('estado', 'pendiente');
      if (error) throw error;
      setEnvasesPendientesCliente(data || []);
    } catch (err) {
      console.error('Error al cargar envases pendientes:', err);
    }
  };

  useEffect(() => {
    loadPendingEnvases(selectedCheckoutClient);
  }, [selectedCheckoutClient]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const client = getClient();
    if (!client) return;

    const empresaId = getEmpresaId();

    const channel = client
      .channel('pos-realtime-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'productos',
        filter: `empresa_id=eq.${empresaId}`
      }, () => {
        loadData();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'combos',
        filter: `empresa_id=eq.${empresaId}`
      }, () => {
        loadData();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'clientes',
        filter: `empresa_id=eq.${empresaId}`
      }, () => {
        loadData();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'configuraciones_empresa',
        filter: `empresa_id=eq.${empresaId}`
      }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [cajaSesion]);

  useEffect(() => {
    const editVentaId = localStorage.getItem('edit_invoice_target_id');
    if (editVentaId && cajaSesion) {
      localStorage.removeItem('edit_invoice_target_id');
      const client = getClient();
      if (client) {
        // Fetch sale details
        client.from('ventas').select('*').eq('id', editVentaId).single().then(({ data: sale }) => {
          if (sale) {
            client.from('detalle_ventas').select('*, producto:productos(*), combo:combos(*)').eq('venta_id', editVentaId).then(({ data: details }) => {
              if (details) {
                const mappedCart = details.map(det => {
                  const isCombo = !!det.combo_id;
                  const id = det.producto_id || det.combo_id;
                  return {
                    id,
                    nombre: det.producto?.nombre || det.combo?.nombre || det.presentacion || 'Artículo',
                    precio: Number(det.precio_unitario),
                    qty: Number(det.cantidad),
                    isCombo,
                    costo: Number(det.costo_unitario || 0),
                    presentacionNombre: det.presentacion !== 'Unidad' && det.presentacion !== 'Combo' && det.presentacion !== 'Envase' ? det.presentacion : null,
                    unidadesDescontadas: det.unidades_descontadas
                  };
                });
                setCart(mappedCart);
                setSelectedCheckoutClient(sale.cliente_id || '');
                setEditingVentaId(sale.id);
                setEditingVentaNumber(sale.factura_numero);
                alert(`Editando Factura #${sale.factura_numero} en el carrito POS.`);
              }
            });
          }
        });
      }
    }
  }, [cajaSesion]);

  // Barcode Keyboard Scanner emulation listener
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e) => {
      // Avoid intercepting inputs except POS catalog search bar
      if (e.target.tagName === 'INPUT' && e.target.placeholder !== "Buscar por nombre, código...") {
        return;
      }
      if (e.target.tagName === 'TEXTAREA') return;

      const currentTime = Date.now();
      if (currentTime - lastKeyTime > 80) {
        buffer = '';
      }
      lastKeyTime = currentTime;

      if (e.key === 'Enter') {
        if (buffer.length > 2) {
          const barcode = buffer.trim();
          handleBarcodeScan(barcode);
          buffer = '';
          e.preventDefault();
        }
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [productos, cart]);

  const handleBarcodeScan = (barcode) => {
    const prod = productos.find(p => p.codigo_barras === barcode || p.codigo === barcode);
    if (prod) {
      handleSelectItem(prod);
    } else {
      console.warn(`Código "${barcode}" no encontrado.`);
    }
  };

  const handleCreatePromoDisplay = async (e) => {
    e.preventDefault();
    const client = getClient();
    if (!client) return;
    try {
      const { error } = await client
        .from('promociones_display')
        .insert([{
          ...newPromo,
          empresa_id: getEmpresaId(),
          estado: 'activo'
        }]);
      if (error) throw error;
      alert('Promoción de pantalla creada con éxito.');
      setNewPromo({ titulo: '', descripcion: '', imagen_url: '', etiqueta: 'OFERTA EXCLUSIVA' });
      loadPromocionesDisplay();
    } catch (err) {
      console.error(err);
      alert('Error creando promoción.');
    }
  };

  const handleDeletePromoDisplay = async (id) => {
    const client = getClient();
    if (!client) return;
    if (!confirm('¿Seguro que desea eliminar esta promoción?')) return;
    try {
      const { error } = await client
        .from('promociones_display')
        .delete()
        .eq('id', id);
      if (error) throw error;
      alert('Promoción eliminada.');
      loadPromocionesDisplay();
    } catch (err) {
      console.error(err);
      alert('Error eliminando promoción.');
    }
  };

  const handleFileUpload = async (file, type) => {
    try {
      const publicUrl = await uploadProductImage(file);
      const client = getClient();
      
      let updatedConfig = { ...displayConfig };
      if (type === 'logo') {
        updatedConfig.logo_url = publicUrl;
        setDisplayConfig(prev => ({ ...prev, logo_url: publicUrl }));
      } else if (type === 'yappy_qr') {
        updatedConfig.yappy_qr_url = publicUrl;
        setDisplayConfig(prev => ({ ...prev, yappy_qr_url: publicUrl }));
      } else if (type === 'promo') {
        setNewPromo(prev => ({ ...prev, imagen_url: publicUrl }));
      }

      // Automatically save to the database if logo or yappy_qr is uploaded
      if (client && (type === 'logo' || type === 'yappy_qr')) {
        await client
          .from('configuraciones_empresa')
          .upsert({
            empresa_id: getEmpresaId(),
            cliente_display_activo: updatedConfig.activo,
            cliente_display_mostrar_promos: updatedConfig.mostrar_promos,
            cliente_display_tiempo_agradecimiento: parseInt(updatedConfig.tiempo_agradecimiento) || 10,
            cliente_display_tiempo_rotacion_promos: parseInt(updatedConfig.tiempo_rotacion_promos) || 10,
            logo_url: updatedConfig.logo_url,
            yappy_qr_url: updatedConfig.yappy_qr_url,
            nombre_comercial: updatedConfig.nombre_comercial,
            ruc: updatedConfig.ruc,
            direccion: updatedConfig.direccion,
            telefono: updatedConfig.telefono
          }, { onConflict: 'empresa_id' });
      }

      alert('Imagen subida y guardada correctamente.');
    } catch (err) {
      console.error(err);
      alert('Error subiendo imagen.');
    }
  };

  const updateCustomerDisplaySession = async (estadoStr, forcedCart = null) => {
    const client = getClient();
    if (!client || !cajaSesion) return;

    try {
      const empresa_id = getEmpresaId();
      const currentCart = forcedCart !== null ? forcedCart : cart;
      
      const ventaActualObj = {
        cart: currentCart.map(item => ({
          nombre: item.nombre,
          precio: item.precio,
          qty: item.qty,
          subtotal: item.precio * item.qty,
          presentacion: item.presentacionNombre || 'Unidad'
        })),
        totals: {
          subtotal: totals.subtotal,
          tax: totals.tax,
          total: totals.total,
          discount: 0
        },
        paymentMethods: {
          efectivo: paymentMethods.efectivo || '',
          yappy: paymentMethods.yappy || '',
          transferencia: paymentMethods.transferencia || '',
          tarjeta: paymentMethods.tarjeta || '',
          credito: paymentMethods.credito || ''
        },
        selectedClient: selectedCheckoutClient ? (shiftCredits.find(c => c.cliente?.id === selectedCheckoutClient)?.cliente?.nombre || '') : ''
      };

      await client.from('customer_display_sessions').upsert({
        empresa_id,
        caja_id: cajaSesion.id,
        venta_actual: ventaActualObj,
        estado: estadoStr,
        updated_at: new Date().toISOString()
      }, { onConflict: 'caja_id' });
    } catch (err) {
      console.error('Error syncing customer display:', err);
    }
  };

  useEffect(() => {
    if (cajaSesion && !isAgradecimiento) {
      const estadoStr = cart.length > 0 ? 'ACTIVA' : 'PROMOCIONES';
      updateCustomerDisplaySession(estadoStr);
    }
  }, [cart, paymentMethods, selectedCheckoutClient, cajaSesion, isAgradecimiento]);

  // Load details of current shift (float sales, expenses, and credits)
  const loadShiftDetails = async (sesionId) => {
    const client = getClient();
    if (!client) return;
    try {
      // Fetch the actual cash session record to get its opening timestamp
      const { data: sesionData, error: sesionErr } = await client
        .from('sesiones_caja')
        .select('*')
        .eq('id', sesionId)
        .single();
      
      if (sesionErr) throw sesionErr;

      // 1. Sales - only filter sales created during this active session
      let salesQuery = client
        .from('ventas')
        .select('*, cliente:clientes(*)')
        .eq('usuario_id', JSON.parse(localStorage.getItem('user_session'))?.id)
        .order('creado_en', { ascending: false });

      if (sesionData) {
        salesQuery = salesQuery.gte('creado_en', sesionData.fecha_apertura);
        if (sesionData.fecha_cierre) {
          salesQuery = salesQuery.lte('creado_en', sesionData.fecha_cierre);
        }
      }

      const { data: sales, error: salesErr } = await salesQuery;
      if (salesErr) throw salesErr;
      setShiftSales(sales || []);

      // 2. Expenses
      const { data: expenses, error: expensesErr } = await client
        .from('gastos')
        .select('*')
        .eq('sesion_id', sesionId);
      if (expensesErr) throw expensesErr;
      setShiftExpenses(expenses || []);

      // 3. Credits
      const { data: credits, error: creditsErr } = await client
        .from('cuentas_por_cobrar')
        .select('*, cliente:clientes(*), venta:ventas(factura_numero, total, fecha)')
        .eq('empresa_id', getEmpresaId());
      if (creditsErr) throw creditsErr;
      setShiftCredits(credits || []);

      // 4. Shift payments (Abonos)
      try {
        const { data: abonos, error: abonosErr } = await client
          .from('pagos_credito')
          .select('*, cuenta_cobrar:cuentas_por_cobrar(id, venta:ventas(factura_numero))')
          .eq('sesion_id', sesionId);
        if (!abonosErr && abonos) {
          setShiftAbonos(abonos);
        } else if (abonosErr) {
          console.warn('Falta columna sesion_id en pagos_credito. Corra las migraciones.');
          setShiftAbonos([]);
        }
      } catch (e) {
        console.warn('Error al cargar pagos_credito del turno:', e);
        setShiftAbonos([]);
      }
    } catch (err) {
      console.error('Error al cargar detalles del turno:', err);
      if (err.message) console.error('Mensaje de error:', err.message);
      if (err.details) console.error('Detalles de error:', err.details);
      if (err.hint) console.error('Sugerencia de error:', err.hint);
      if (err.code) console.error('Código de error:', err.code);
    }
  };

  // Check stock availability
  const checkStockAvailability = (item, requestedQty, existingCartItems = []) => {
    const currentCartQty = existingCartItems
      .filter(cartItem => cartItem.id === item.id && !cartItem.isCombo)
      .reduce((sum, cartItem) => sum + (cartItem.unidadesDescontadas || cartItem.qty), 0);

    if (item.isCombo) {
      for (const det of item.combo_detalles || []) {
        const prod = productos.find(p => p.id === det.producto_id);
        if (!prod) continue;
        if (prod.controla_inventario === false) continue;
        
        const prodReservedInCart = existingCartItems
          .filter(cartItem => !cartItem.isCombo && cartItem.id === prod.id)
          .reduce((sum, cartItem) => sum + (cartItem.unidadesDescontadas || cartItem.qty), 0) +
          existingCartItems
          .filter(cartItem => cartItem.isCombo)
          .reduce((sum, cartItem) => {
            const match = (cartItem.combo_detalles || []).find(d => d.producto_id === prod.id);
            return sum + (match ? match.cantidad * cartItem.qty : 0);
          }, 0);

        const needed = det.cantidad * requestedQty;
        if (prod.stock < prodReservedInCart + needed) {
          return {
            available: false,
            message: `No se puede vender el combo porque uno o más productos no tienen inventario suficiente.`,
            detail: `Producto faltante: ${prod.nombre}\nExistencia actual: ${prod.stock}\nCantidad requerida: ${prodReservedInCart + needed}`
          };
        }
      }
      return { available: true };
    } else {
      if (item.controla_inventario === false) {
        return { available: true };
      }
      if (item.stock < currentCartQty + requestedQty) {
        return {
          available: false,
          message: `Inventario insuficiente para ${item.nombre}.`,
          detail: `Existencia actual: ${item.stock}\nCantidad solicitada: ${currentCartQty + requestedQty}`
        };
      }
      return { available: true };
    }
  };

  // Add Item to Cart
  const handleSelectItem = (item) => {
    if (!cajaSesion) {
      alert('Debe abrir la caja primero antes de vender.');
      setActiveOptionTab('abrir_caja');
      setIsOptionsOpen(true);
      return;
    }

    if (item.isCombo) {
      const stockCheck = checkStockAvailability(item, 1, cart);
      if (!stockCheck.available) {
        alert(`${stockCheck.message}\n\n${stockCheck.detail}`);
        return;
      }

      setCart(prev => {
        const existing = prev.find(i => i.id === item.id && i.isCombo);
        if (existing) {
          return prev.map(i => i.id === item.id && i.isCombo ? { ...i, qty: i.qty + 1 } : i);
        } else {
          return [...prev, {
            id: item.id,
            nombre: item.nombre,
            precio: parseFloat(item.precio_venta),
            costo: parseFloat(item.precio_venta),
            qty: 1,
            isCombo: true,
            combo_detalles: item.combo_detalles
          }];
        }
      });
    } else {
      if (item.vende_presentaciones && (item.presentaciones || []).length > 0) {
        setPresModalProduct(item);
      } else {
        if (item.requiere_envase) {
          setEnvaseModalProduct(item);
          setEnvaseModalStep('pregunta');
          setEnvaseSelectedPresentation(null);
          return;
        }

        const stockCheck = checkStockAvailability(item, 1, cart);
        if (!stockCheck.available) {
          alert(`${stockCheck.message}\n\n${stockCheck.detail}`);
          return;
        }

        setCart(prev => {
          const existing = prev.find(i => i.id === item.id && !i.isCombo && !i.presentacionNombre);
          if (existing) {
            return prev.map(i => i.id === item.id && !i.isCombo && !i.presentacionNombre ? { ...i, qty: i.qty + 1 } : i);
          } else {
            return [...prev, {
              id: item.id,
              nombre: item.nombre,
              precio: parseFloat(item.precio_venta),
              costo: parseFloat(item.precio_costo),
              qty: 1,
              isCombo: false,
              impuesto: parseFloat(item.impuesto) || 0,
              product: item
            }];
          }
        });
      }
    }
  };

  const handleSelectPresentation = (product, pres) => {
    if (product.requiere_envase) {
      setEnvaseModalProduct(product);
      setEnvaseModalStep('pregunta');
      setEnvaseSelectedPresentation(pres);
      setPresModalProduct(null);
      return;
    }

    const stockCheck = checkStockAvailability(product, parseFloat(pres.cantidad), cart);
    if (!stockCheck.available) {
      alert(`${stockCheck.message}\n\n${stockCheck.detail}`);
      return;
    }

    setCart(prev => {
      const existing = prev.find(i => i.id === product.id && i.presentacionNombre === pres.nombre);
      if (existing) {
        return prev.map(i => i.id === product.id && i.presentacionNombre === pres.nombre 
          ? { 
              ...i, 
              qty: i.qty + 1, 
              unidadesDescontadas: (i.qty + 1) * parseFloat(pres.cantidad) 
            } 
          : i
        );
      } else {
        return [...prev, {
          id: product.id,
          nombre: `${product.nombre} (${pres.nombre})`,
          precio: parseFloat(pres.precio),
          costo: parseFloat(product.precio_costo) * parseFloat(pres.cantidad),
          qty: 1,
          isCombo: false,
          presentacionNombre: pres.nombre,
          unidadesDescontadas: parseFloat(pres.cantidad),
          impuesto: parseFloat(product.impuesto) || 0,
          product: product
        }];
      }
    });

    setPresModalProduct(null);
  };

  const addToCartWithEnvase = (product, pres, envaseAction, envaseTipo = null, clientIdOverride = null) => {
    const effectiveClient = clientIdOverride || selectedCheckoutClient;
    if (envaseAction === 'ENVASE_PRESTADO' && !effectiveClient) {
      setEnvaseModalStep('buscar_cliente');
      setEnvaseClientSearch('');
      return;
    }
    // If a client was passed directly, make sure the checkout state knows about it too
    if (clientIdOverride && clientIdOverride !== selectedCheckoutClient) {
      setSelectedCheckoutClient(clientIdOverride);
    }

    const qtyUnits = pres ? parseFloat(pres.cantidad) : 1;
    const stockCheck = checkStockAvailability(product, qtyUnits, cart);
    if (!stockCheck.available) {
      alert(`${stockCheck.message}\n\n${stockCheck.detail}`);
      return;
    }

    setCart(prev => {
      const existing = pres 
        ? prev.find(i => i.id === product.id && i.presentacionNombre === pres.nombre)
        : prev.find(i => i.id === product.id && !i.isCombo && !i.presentacionNombre);

      let newCart = [...prev];
      if (existing) {
        newCart = prev.map(i => {
          if (pres && i.id === product.id && i.presentacionNombre === pres.nombre) {
            return { 
              ...i, 
              qty: i.qty + 1, 
              unidadesDescontadas: (i.qty + 1) * qtyUnits,
              envaseAction,
              envaseTipo
            };
          } else if (!pres && i.id === product.id && !i.isCombo && !i.presentacionNombre) {
            return { 
              ...i, 
              qty: i.qty + 1,
              envaseAction,
              envaseTipo
            };
          }
          return i;
        });
      } else {
        const itemObj = pres ? {
          id: product.id,
          nombre: `${product.nombre} (${pres.nombre})`,
          precio: parseFloat(pres.precio),
          costo: parseFloat(product.precio_costo) * qtyUnits,
          qty: 1,
          isCombo: false,
          presentacionNombre: pres.nombre,
          unidadesDescontadas: qtyUnits,
          impuesto: parseFloat(product.impuesto) || 0,
          product: product,
          envaseAction,
          envaseTipo
        } : {
          id: product.id,
          nombre: product.nombre,
          precio: parseFloat(product.precio_venta),
          costo: parseFloat(product.precio_costo),
          qty: 1,
          isCombo: false,
          impuesto: parseFloat(product.impuesto) || 0,
          product: product,
          envaseAction,
          envaseTipo
        };
        newCart.push(itemObj);
      }

      if (envaseAction === 'ENVASE_VENDIDO' && envaseTipo) {
        const price = envaseTipo === 'caja' 
          ? parseFloat(product.precio_envase_caja || 3.00) 
          : parseFloat(product.precio_envase_unidad || 0.10);
        const name = `Envase - ${envaseTipo === 'caja' ? 'Caja' : 'Unidad'} (${product.nombre})`;
        const envaseId = `envase_fee_${product.id}_${envaseTipo}`;
        
        const existingFee = newCart.find(i => i.id === envaseId);
        if (existingFee) {
          newCart = newCart.map(i => i.id === envaseId ? { ...i, qty: i.qty + 1 } : i);
        } else {
          newCart.push({
            id: envaseId,
            nombre: name,
            precio: price,
            costo: 0,
            qty: 1,
            isCombo: false,
            isEnvase: true,
            impuesto: 0,
            envaseProductRef: product.id,
            envaseAction: 'ENVASE_VENDIDO',
            envaseTipo
          });
        }
      }

      return newCart;
    });

    setEnvaseModalProduct(null);
    setEnvaseModalStep('pregunta');
    setEnvaseSelectedPresentation(null);
  };

  const handleSaveQuickClient = async (e) => {
    e.preventDefault();
    if (!quickClientNombre || quickClientNombre.trim() === '') {
      alert('Por favor ingrese el nombre del cliente.');
      return;
    }
    const client = getClient();
    if (!client) return;

    setIsSavingQuickClient(true);
    try {
      const { data, error } = await client
        .from('clientes')
        .insert([{
          empresa_id: getEmpresaId(),
          nombre: quickClientNombre.trim(),
          telefono: quickClientTelefono.trim() || null,
          cedula: quickClientCedula.trim() || null
        }])
        .select()
        .single();

      if (error) throw error;

      // Add to clients list
      setClientes(prev => [...prev, data]);
      // Select the new client
      setSelectedCheckoutClient(data.id);
      
      // Continue and add the loaned container
      addToCartWithEnvase(envaseModalProduct, envaseSelectedPresentation, 'ENVASE_PRESTADO');
      
      // Clear inputs
      setQuickClientNombre('');
      setQuickClientTelefono('');
      setQuickClientCedula('');
    } catch (err) {
      console.error('Error al guardar cliente rápido para envase:', err);
      alert('Error al registrar cliente: ' + (err.message || 'Error desconocido'));
    } finally {
      setIsSavingQuickClient(false);
    }
  };

  // Quick action sidebar select
  const handleQuickAdd = (keyword) => {
    const prod = productos.find(p => p.nombre.toLowerCase().includes(keyword));
    if (prod) {
      handleSelectItem(prod);
    } else {
      alert(`No se encontró ningún producto de marcación rápida para "${keyword}".`);
    }
  };

  const handleChangeQty = (index, delta) => {
    const item = cart[index];
    const newQty = item.qty + delta;
    handleSetQty(index, newQty);
  };

  const handleRemoveFromCart = (index) => {
    setCart(prev => prev.filter((_, idx) => idx !== index));
  };

  // Edit quantity manually
  const handleSetQty = (index, value) => {
    if (value < 0) return;
    if (value === 0) {
      setCart(prev => prev.filter((_, idx) => idx !== index));
      return;
    }

    const item = cart[index];
    const delta = value - item.qty;

    if (item.isCombo) {
      const stockCheck = checkStockAvailability(item, delta, cart);
      if (delta > 0 && !stockCheck.available) {
        alert(`${stockCheck.message}\n\n${stockCheck.detail}`);
        return;
      }
    } else {
      const unitEquivalent = item.unidadesDescontadas ? (item.unidadesDescontadas / item.qty) : 1;
      const stockCheck = checkStockAvailability(item.product, delta * unitEquivalent, cart);
      if (delta > 0 && !stockCheck.available) {
        alert(`${stockCheck.message}\n\n${stockCheck.detail}`);
        return;
      }
    }

    setCart(prev => prev.map((item, idx) => {
      if (idx === index) {
        const unitEquivalent = item.unidadesDescontadas ? (item.unidadesDescontadas / item.qty) : null;
        return {
          ...item,
          qty: value,
          unidadesDescontadas: unitEquivalent ? value * unitEquivalent : null
        };
      }
      return item;
    }));
  };

  // Calculations
  const calculateTotals = () => {
    let subtotal = 0;
    let tax = 0;

    cart.forEach(item => {
      const totalItem = item.precio * item.qty;
      if (item.isCombo) {
        subtotal += totalItem;
      } else {
        const itemTaxPct = item.impuesto || 0;
        const itemBase = totalItem / (1 + (itemTaxPct / 100));
        subtotal += itemBase;
        tax += (totalItem - itemBase);
      }
    });

    let discountAmount = 0;
    if (discountType === 'porcentaje') {
      discountAmount = subtotal * (discountValue / 100);
      discountAmount = Math.min(discountAmount, subtotal);
      const subtotalAfterDiscount = subtotal - discountAmount;
      const taxAfterDiscount = subtotal > 0 ? tax * (subtotalAfterDiscount / subtotal) : 0;
      const total = subtotalAfterDiscount + taxAfterDiscount;
      return { 
        subtotal, 
        tax: taxAfterDiscount, 
        discount: discountAmount, 
        total 
      };
    } else {
      discountAmount = discountValue;
      const totalBeforeDiscount = subtotal + tax;
      discountAmount = Math.min(discountAmount, totalBeforeDiscount);
      const total = totalBeforeDiscount - discountAmount;
      return { 
        subtotal, 
        tax, 
        discount: discountAmount, 
        total 
      };
    }
  };

  const totals = calculateTotals();

  // Filter Catalog
  const posItems = [
    ...productos.map(p => ({ ...p, isCombo: false })),
    ...combos.map(c => ({ ...c, isCombo: true }))
  ];

  const filteredItems = posItems.filter(item => {
    const matchesSearch = item.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.codigo && item.codigo.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.codigo_barras && item.codigo_barras.includes(searchTerm));

    const matchesCategory = selectedCategory === 'all' || 
      (!item.isCombo && item.categoria_id === selectedCategory);

    const matchesFavorite = !showOnlyFavorites || favorites.includes(item.id);

    return matchesSearch && matchesCategory && matchesFavorite && item.estado === 'activo';
  });

  // Action handlers
  const handleOpenCaja = async (e) => {
    e.preventDefault();
    if (isSubmittingApertura) return;
    const client = getClient();
    if (!client) return;
    setIsSubmittingApertura(true);
    try {
      const sesionId = crypto.randomUUID();
      const empresa_id = getEmpresaId();
      const user = JSON.parse(localStorage.getItem('user_session'));

      const newSession = {
        id: sesionId,
        empresa_id,
        usuario_id: user.id,
        monto_apertura: parseFloat(aperturaMonto) || 0,
        estado: 'ABIERTA',
        fecha_apertura: new Date().toISOString()
      };

      const { data, error } = await client.from('sesiones_caja').insert([newSession]).select().single();
      if (error) throw error;

      localStorage.setItem('caja_sesion', JSON.stringify(data));
      setCajaSesion(data);
      alert('Caja abierta correctamente.');
      setIsOptionsOpen(false);
      loadShiftDetails(data.id);
    } catch (err) {
      console.error(err);
      alert('Error abriendo caja: ' + (err.message || err.details || JSON.stringify(err)));
    } finally {
      setIsSubmittingApertura(false);
    }
  };

  const handleAddGasto = async (e) => {
    e.preventDefault();
    if (isSubmittingGasto) return;
    const client = getClient();
    if (!client || !cajaSesion) return;
    setIsSubmittingGasto(true);
    try {
      const empresa_id = getEmpresaId();
      const user = JSON.parse(localStorage.getItem('user_session'));

      const newExpense = {
        empresa_id,
        responsable_id: user.id,
        sesion_id: cajaSesion.id,
        monto: parseFloat(gastoMonto) || 0,
        motivo: gastoMotivo
      };

      const { error } = await client.from('gastos').insert([newExpense]);
      if (error) throw error;

      alert('Gasto registrado con éxito.');
      setGastoMonto('');
      setGastoMotivo('');
      loadShiftDetails(cajaSesion.id);
    } catch (err) {
      console.error('Error al registrar gasto:', err);
      if (err.message) console.error('Mensaje de error:', err.message);
      if (err.details) console.error('Detalles de error:', err.details);
      if (err.hint) console.error('Sugerencia de error:', err.hint);
      if (err.code) console.error('Código de error:', err.code);
      alert('Error registrando gasto. Revisa la consola para más detalles.');
    } finally {
      setIsSubmittingGasto(false);
    }
  };

  const handleCreateClient = async (e) => {
    e.preventDefault();
    if (isSubmittingClient) return;
    const client = getClient();
    if (!client) return;
    setIsSubmittingClient(true);
    try {
      const empresa_id = getEmpresaId();
      const { error } = await client.from('clientes').insert([{
        ...newClient,
        empresa_id
      }]);
      if (error) throw error;

      alert('Cliente creado con éxito.');
      setNewClient({ nombre: '', telefono: '', cedula: '', direccion: '' });
      loadData();
    } catch (err) {
      console.error(err);
      alert('Error creando cliente.');
    } finally {
      setIsSubmittingClient(false);
    }
  };

  // Ventas en espera queue handlers
  const handleSaveVentaEspera = () => {
    if (cart.length === 0) return;
    const newQueueItem = {
      id: crypto.randomUUID(),
      referencia: esperaRef || 'Sin referencia',
      fecha: new Date().toLocaleTimeString(),
      cart: [...cart]
    };
    const updated = [...ventasEspera, newQueueItem];
    setVentasEspera(updated);
    localStorage.setItem('ventas_espera', JSON.stringify(updated));
    setCart([]);
    setEsperaRef('');
    alert('Venta guardada en espera.');
  };

  const handleLoadVentaEspera = (item) => {
    setCart(item.cart);
    const updated = ventasEspera.filter(i => i.id !== item.id);
    setVentasEspera(updated);
    localStorage.setItem('ventas_espera', JSON.stringify(updated));
  };

  // Register payment (abono)
  const handleRegisterAbono = async (e) => {
    e.preventDefault();
    const client = getClient();
    if (!client || !selectedCreditClient) return;
    try {
      const empresa_id = getEmpresaId();
      const user = JSON.parse(localStorage.getItem('user_session'));

      // Update credit balance
      const newSaldo = selectedCreditClient.saldo_pendiente - parseFloat(abonoMonto);
      const { error: updateErr } = await client
        .from('cuentas_por_cobrar')
        .update({ saldo_pendiente: Math.max(0, newSaldo) })
        .eq('id', selectedCreditClient.id);

      if (updateErr) throw updateErr;

      // Register payment details in database
      const { error: paymentErr } = await client.from('pagos_credito').insert([{
        empresa_id,
        cuenta_cobrar_id: selectedCreditClient.id,
        monto: parseFloat(abonoMonto),
        fecha: new Date().toISOString().split('T')[0]
      }]);

      if (paymentErr) throw paymentErr;

      // Register payment in audit log
      const { error: auditErr } = await client.from('movimientos_caja').insert([{
        empresa_id,
        sesion_id: cajaSesion.id,
        caja_id: cajaSesion.caja_id,
        usuario_id: user.id,
        tipo: 'ABONO',
        monto: parseFloat(abonoMonto)
      }]);

      if (auditErr) throw auditErr;

      alert('Abono registrado con éxito.');
      setAbonoMonto('');
      setSelectedCreditClient(null);
      loadShiftDetails(cajaSesion.id);
    } catch (err) {
      console.error('Error al registrar abono:', err);
      if (err.message) console.error('Mensaje de error:', err.message);
      if (err.details) console.error('Detalles de error:', err.details);
      if (err.hint) console.error('Sugerencia de error:', err.hint);
      if (err.code) console.error('Código de error:', err.code);
      alert('Error registrando abono. Revisa la consola para más detalles.');
    }
  };

  const getFastCashButtons = (total) => {
    const ceil = Math.ceil(total);
    const m5 = Math.ceil(total / 5) * 5;
    const m10 = Math.ceil(total / 10) * 10;
    const m20 = Math.ceil(total / 20) * 20;
    const m50 = Math.ceil(total / 50) * 50;
    const m100 = Math.ceil(total / 100) * 100;
    
    const candidates = [
      ceil,
      m5,
      m10,
      m20,
      m20 + 20,
      m50,
      m100
    ];
    
    const uniqueSorted = Array.from(new Set(candidates))
      .filter(v => v >= total)
      .sort((a, b) => a - b);
      
    return uniqueSorted.slice(0, 4);
  };

  const selectPaymentMethod = (method) => {
    setSelectedCheckoutMethod(method);
    if (method === 'efectivo') {
      setPaymentMethods({ efectivo: '', yappy: '', transferencia: '', tarjeta: '', credito: '' });
    } else if (method === 'yappy') {
      setPaymentMethods({ efectivo: '', yappy: totals.total.toFixed(2), transferencia: '', tarjeta: '', credito: '' });
    } else if (method === 'transferencia') {
      setPaymentMethods({ efectivo: '', yappy: '', transferencia: totals.total.toFixed(2), tarjeta: '', credito: '' });
    } else if (method === 'tarjeta') {
      setPaymentMethods({ efectivo: '', yappy: '', transferencia: '', tarjeta: totals.total.toFixed(2), credito: '' });
    } else if (method === 'credito') {
      setPaymentMethods({ efectivo: '', yappy: '', transferencia: '', tarjeta: '', credito: totals.total.toFixed(2) });
    } else if (method === 'mixto') {
      setPaymentMethods({ efectivo: '', yappy: '', transferencia: '', tarjeta: '', credito: '' });
    }
  };

  // Checkout submit
  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingCheckout) return;
    const client = getClient();
    if (!client || !cajaSesion) return;

    // Enforce selecting client if there are loaned containers
    const hasPrestarEnvase = cart.some(item => item.envaseAction === 'ENVASE_PRESTADO');
    if (hasPrestarEnvase && !selectedCheckoutClient) {
      alert('Debe seleccionar un cliente para poder realizar un préstamo de envases.');
      return;
    }

    const totalPaid = selectedCheckoutMethod === 'mixto'
      ? Object.values(paymentMethods).reduce((sum, val) => sum + (parseFloat(val) || 0), 0)
      : (selectedCheckoutMethod === 'efectivo'
          ? (parseFloat(paymentMethods.efectivo) || 0)
          : (parseFloat(paymentMethods[selectedCheckoutMethod]) || 0));

    if (totalPaid < totals.total) {
      alert(`El monto pagado ($${totalPaid.toFixed(2)}) es menor al total ($${totals.total.toFixed(2)})`);
      return;
    }

    const creditAmountVal = selectedCheckoutMethod === 'mixto'
      ? (parseFloat(paymentMethods.credito) || 0)
      : (selectedCheckoutMethod === 'credito' ? totals.total : 0);

    if (creditAmountVal > 0 && !selectedCheckoutClient) {
      alert('Debe seleccionar un cliente para registrar la cuenta por cobrar.');
      return;
    }

    setIsSubmittingCheckout(true);
    try {
      let ventaId = editingVentaId || crypto.randomUUID();
      const empresa_id = getEmpresaId();
      const user = JSON.parse(localStorage.getItem('user_session'));
      let facNum = editingVentaNumber || ('FAC-' + Date.now().toString().substring(6));

      const pagoDetalles = selectedCheckoutMethod === 'mixto'
        ? Object.entries(paymentMethods)
            .filter(([_, val]) => parseFloat(val) > 0)
            .map(([metodo, val]) => {
              const mVal = parseFloat(val) || 0;
              if (metodo === 'efectivo') {
                const cashRec = parseFloat(paymentMethods.efectivo) || mVal;
                return {
                  metodo,
                  monto: mVal,
                  recibido: cashRec,
                  cambio: Math.max(0, cashRec - mVal)
                };
              }
              return { metodo, monto: mVal };
            })
        : [{ 
            metodo: selectedCheckoutMethod, 
            monto: totals.total,
            recibido: selectedCheckoutMethod === 'efectivo' ? (parseFloat(paymentMethods.efectivo) || totals.total) : undefined,
            cambio: selectedCheckoutMethod === 'efectivo' ? Math.max(0, (parseFloat(paymentMethods.efectivo) || totals.total) - totals.total) : undefined
          }];

      if (editingVentaId) {
        // First restore stock of old items
        const { data: oldDetails } = await client
          .from('detalle_ventas')
          .select('*')
          .eq('venta_id', editingVentaId);
          
        if (oldDetails && oldDetails.length > 0) {
          for (const item of oldDetails) {
            if (item.producto_id) {
              const qtyToRestore = item.es_caja && item.unidades_descontadas ? Number(item.unidades_descontadas) : Number(item.cantidad);
              const { data: prod } = await client.from('productos').select('stock, controla_inventario').eq('id', item.producto_id).single();
              if (prod && prod.controla_inventario !== false) {
                await client.from('productos').update({ stock: Number(prod.stock) + qtyToRestore }).eq('id', item.producto_id);
              }
            }
          }
        }

        // Delete old details, envases, and accounts receivable
        await client.from('detalle_ventas').delete().eq('venta_id', editingVentaId);
        await client.from('cuentas_por_cobrar').delete().eq('venta_id', editingVentaId);
        await client.from('movimientos_envases').delete().eq('venta_id', editingVentaId);
        await client.from('envases_prestados').delete().eq('venta_id', editingVentaId);

        // Update sales record
        const { error: saleErr } = await client.from('ventas').update({
          cliente_id: selectedCheckoutClient || null,
          subtotal: totals.subtotal,
          impuesto: totals.tax,
          descuento: totals.discount,
          total: totals.total,
          metodo_pago_detalles: pagoDetalles,
        }).eq('id', editingVentaId);

        if (saleErr) throw saleErr;
      } else {
        // 1. Create sale record
        const { error: saleErr } = await client.from('ventas').insert([{
          id: ventaId,
          empresa_id,
          cliente_id: selectedCheckoutClient || null,
          factura_numero: facNum,
          fecha: new Date().toISOString().split('T')[0],
          subtotal: totals.subtotal,
          descuento: totals.discount,
          impuesto: totals.tax,
          total: totals.total,
          metodo_pago_detalles: pagoDetalles,
          estado: 'ACTIVA',
          usuario_id: user.id
        }]);

        if (saleErr) throw saleErr;
      }

      // 2. Create details — build each row with only columns that exist in the DB
      const detailsInsert = cart.map(item => {
        const row = {
          venta_id: ventaId,
          producto_id: item.isCombo ? null : (item.isEnvase ? null : item.id),
          cantidad: item.qty,
          precio_unitario: item.precio,
          es_caja: !!item.presentacionNombre,
          subtotal: item.precio * item.qty
        };
        // These columns may or may not exist depending on whether the migration ran
        row.combo_id = item.isCombo ? item.id : null;
        row.costo_unitario = item.isCombo ? 0 : (item.costo || 0);
        row.presentacion = item.presentacionNombre || (item.isCombo ? 'Combo' : (item.isEnvase ? 'Envase' : 'Unidad'));
        row.unidades_descontadas = item.unidadesDescontadas || null;
        return row;
      });

      // Try inserting with all columns first; if it fails due to missing columns, retry with basic columns only
      let detailsErr;
      const { error: detErr1 } = await client.from('detalle_ventas').insert(detailsInsert);
      detailsErr = detErr1;

      if (detailsErr && detailsErr.code === 'PGRST204') {
        console.warn('Some detalle_ventas columns not found, retrying with basic columns...');
        const basicInsert = cart.map(item => ({
          venta_id: ventaId,
          producto_id: item.isCombo ? null : (item.isEnvase ? null : item.id),
          cantidad: item.qty,
          precio_unitario: item.precio,
          costo_unitario: item.isCombo ? 0 : (item.costo || 0),
          es_caja: !!item.presentacionNombre,
          subtotal: item.precio * item.qty
        }));
        const { error: detErr2 } = await client.from('detalle_ventas').insert(basicInsert);
        detailsErr = detErr2;
      }
      if (detailsErr) throw detailsErr;

      // 3. Create credit record if credit method is used
      if (creditAmountVal > 0 && selectedCheckoutClient) {
        const { error: creditErr } = await client.from('cuentas_por_cobrar').insert([{
          empresa_id,
          cliente_id: selectedCheckoutClient,
          venta_id: ventaId,
          monto_total: creditAmountVal,
          saldo_pendiente: creditAmountVal,
          fecha_vencimiento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }]);
        if (creditErr) throw creditErr;

        // Log to audit table
        await client.from('auditoria').insert([{
          empresa_id,
          usuario_id: user.id,
          accion: 'CREACION CREDITO',
          modulo: 'Créditos',
          registro_afectado: ventaId,
          detalle_completo: `Crédito creado por valor de $${creditAmountVal.toFixed(2)} para la factura #${facNum}. Vendedor: ${user.nombre || user.email}`
        }]);
      }

      // 3.5. Create envase records if any
      const envasesPrestadosInserts = [];
      const movimientosEnvasesInserts = [];

      cart.forEach(item => {
        if (item.envaseAction === 'DEVOLVIO_VACIOS') {
          movimientosEnvasesInserts.push({
            empresa_id,
            cliente_id: selectedCheckoutClient || null,
            venta_id: ventaId,
            producto_id: item.id,
            tipo_movimiento: 'DEVOLVIO_VACIOS',
            cantidad: item.qty,
            usuario_id: user.id,
            notas: `Devolvió envases vacíos al comprar ${item.nombre}`
          });
        } else if (item.envaseAction === 'ENVASE_PRESTADO') {
          envasesPrestadosInserts.push({
            empresa_id,
            cliente_id: selectedCheckoutClient,
            venta_id: ventaId,
            producto_id: item.id,
            cantidad_envases: item.qty,
            usuario_id: user.id,
            estado: 'pendiente'
          });
          movimientosEnvasesInserts.push({
            empresa_id,
            cliente_id: selectedCheckoutClient,
            venta_id: ventaId,
            producto_id: item.id,
            tipo_movimiento: 'ENVASE_PRESTADO',
            cantidad: item.qty,
            usuario_id: user.id,
            notas: `Préstamo de envases al comprar ${item.nombre}`
          });
        } else if (item.isEnvase && item.envaseAction === 'ENVASE_VENDIDO') {
          movimientosEnvasesInserts.push({
            empresa_id,
            cliente_id: selectedCheckoutClient || null,
            venta_id: ventaId,
            producto_id: item.envaseProductRef,
            tipo_movimiento: 'ENVASE_VENDIDO',
            cantidad: item.qty,
            usuario_id: user.id,
            notas: `Envase vendido (${item.envaseTipo === 'caja' ? 'Caja' : 'Unidad'})`
          });
        }
      });

      if (envasesPrestadosInserts.length > 0) {
        const { error: prestadoErr } = await client.from('envases_prestados').insert(envasesPrestadosInserts);
        if (prestadoErr) throw prestadoErr;
      }

      if (movimientosEnvasesInserts.length > 0) {
        const { error: movsErr } = await client.from('movimientos_envases').insert(movimientosEnvasesInserts);
        if (movsErr) throw movsErr;
      }

      // Prepare print target with sale details BEFORE clearing cart
      const cartSnapshot = [...cart]; // Capture cart before clearing
      const newSaleWithDetails = {
        id: ventaId,
        factura_numero: facNum,
        fecha: new Date().toISOString().split('T')[0],
        subtotal: totals.subtotal,
        descuento: totals.discount,
        impuesto: totals.tax,
        total: totals.total,
        metodo_pago_detalles: pagoDetalles,
        estado: 'ACTIVA',
        cliente_id: selectedCheckoutClient || null,
        detalles: cartSnapshot.map(item => ({
          producto: { nombre: item.nombre, codigo: item.codigo },
          cantidad: item.qty,
          precio_unitario: item.precio,
          es_caja: !!item.presentacionNombre,
          presentacion: item.presentacionNombre || (item.isCombo ? 'Combo' : (item.isEnvase ? 'Envase' : 'Unidad')),
          subtotal: item.precio * item.qty
        }))
      };

      if (creditAmountVal > 0) {
        newSaleWithDetails.creditRecord = {
          monto_total: creditAmountVal,
          saldo_pendiente: creditAmountVal,
          fecha_vencimiento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        };
        newSaleWithDetails.abonosTotal = 0;
      }

      // Upsert the thanks state
      setIsAgradecimiento(true);
      await updateCustomerDisplaySession('AGRADECIMIENTO');

      // Clear checkout state
      setCart([]);
      setDiscountType('porcentaje');
      setDiscountValue(0);
      setIsCheckoutOpen(false);
      setPaymentMethods({ efectivo: '', yappy: '', transferencia: '', tarjeta: '', credito: '' });
      setSelectedCheckoutClient('');
      setEditingVentaId(null);
      setEditingVentaNumber(null);

      // Open print modal
      setPrintTarget(newSaleWithDetails);
      setIsPrintModalOpen(true);

      setTimeout(async () => {
        setIsAgradecimiento(false);
      }, displayConfig.tiempo_agradecimiento * 1000);

      loadData();
    } catch (err) {
      console.error('Error al registrar venta:', err);
      if (err.message) console.error('Mensaje de error:', err.message);
      if (err.details) console.error('Detalles de error:', err.details);
      if (err.hint) console.error('Sugerencia de error:', err.hint);
      if (err.code) console.error('Código de error:', err.code);
      alert('Error registrando la venta. Revisa la consola para más detalles.');
    } finally {
      setIsSubmittingCheckout(false);
    }
  };

  const handlePrintSalePrompt = async (sale) => {
    const client = getClient();
    if (!client) return;

    try {
      const { data: details, error } = await client
        .from('detalle_ventas')
        .select(`
          *,
          producto:productos(nombre, codigo)
        `)
        .eq('venta_id', sale.id);

      if (error) throw error;

      const { data: creditData } = await client
        .from('cuentas_por_cobrar')
        .select('*')
        .eq('venta_id', sale.id)
        .maybeSingle();

      let abonosSum = 0;
      if (creditData) {
        const { data: payments } = await client
          .from('pagos_credito')
          .select('monto')
          .eq('cuenta_cobrar_id', creditData.id);
        
        abonosSum = (payments || []).reduce((sum, p) => sum + (parseFloat(p.monto) || 0), 0);
      }

      const saleWithDetails = {
        ...sale,
        detalles: details || [],
        creditRecord: creditData || null,
        abonosTotal: abonosSum
      };

      setPrintTarget(saleWithDetails);
      setIsPrintModalOpen(true);
    } catch (err) {
      console.error('Error al cargar detalles para impresión:', err);
      alert('Error cargando los detalles de la venta.');
    }
  };

  const handleEditSale = async (sale) => {
    const client = getClient();
    if (!client) return;
    try {
      const { data: details, error } = await client
        .from('detalle_ventas')
        .select(`
          *,
          producto:productos(*),
          combo:combos(*)
        `)
        .eq('venta_id', sale.id);

      if (error) throw error;

      const mappedCart = details.map(det => {
        const isCombo = !!det.combo_id;
        const id = det.producto_id || det.combo_id;
        return {
          id,
          nombre: det.producto?.nombre || det.combo?.nombre || det.presentacion || 'Artículo',
          precio: Number(det.precio_unitario),
          qty: Number(det.cantidad),
          isCombo,
          costo: Number(det.costo_unitario || 0),
          presentacionNombre: det.presentacion !== 'Unidad' && det.presentacion !== 'Combo' && det.presentacion !== 'Envase' ? det.presentacion : null,
          unidadesDescontadas: det.unidades_descontadas
        };
      });

      setCart(mappedCart);
      setSelectedCheckoutClient(sale.cliente_id);
      setEditingVentaId(sale.id);
      setEditingVentaNumber(sale.factura_numero);
      
      // Close options modal so cashier can work in main screen
      setIsOptionsOpen(false);
      alert(`Editando Factura #${sale.factura_numero}. El carrito se ha cargado con los productos de la venta.`);
    } catch (err) {
      console.error('Error al cargar factura para edición:', err);
      alert('Error al cargar la factura para edición: ' + err.message);
    }
  };

  const handleDeleteInvoice = async (ventaId) => {
    if (!window.confirm('¿Está seguro de que desea ELIMINAR COMPLETAMENTE esta factura y sus registros asociados? Esto restaurará el stock del inventario.')) {
      return;
    }
    const client = getClient();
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
            const { data: prod } = await client.from('productos').select('stock, controla_inventario').eq('id', item.producto_id).single();
            if (prod && prod.controla_inventario !== false) {
              await client.from('productos').update({ stock: Number(prod.stock) + qtyToRestore }).eq('id', item.producto_id);
            }
          }
        }
      }

      // 3. Delete the sale (CASCADE will delete details, accounts receivable, payments)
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
        detalle_completo: `Factura eliminada por completo por el usuario ${user.nombre || user.email || 'desconocido'}. Stock devuelto al inventario.`
      }]);

      alert('Factura eliminada del sistema y stock restaurado con éxito.');
      loadData();
      if (cajaSesion) {
        loadShiftDetails(cajaSesion.id);
      }
    } catch (err) {
      console.error('Error al eliminar factura:', err);
      alert('Error al eliminar factura: ' + err.message);
    }
  };

  const handleAnularFactura = async (ventaId) => {
    const motivo = prompt('Por favor, introduce el motivo de la anulación / devolución:');
    if (!motivo) {
      if (motivo !== null) alert('El motivo es obligatorio para anular la factura.');
      return;
    }

    const client = getClient();
    if (!client) return;

    try {
      const user = JSON.parse(localStorage.getItem('user_session'));
      const { error } = await client.rpc('anular_factura', {
        p_venta_id: ventaId,
        p_usuario_anulo: user.id,
        p_motivo: motivo
      });

      if (error) throw error;
      
      alert('Venta anulada y devuelta al inventario correctamente.');
      loadData();
      if (cajaSesion) {
        loadShiftDetails(cajaSesion.id);
      }
    } catch (err) {
      console.error('Error al anular factura:', err);
      if (err.message) console.error('Mensaje de error:', err.message);
      if (err.details) console.error('Detalles de error:', err.details);
      if (err.hint) console.error('Sugerencia de error:', err.hint);
      if (err.code) console.error('Código de error:', err.code);
      alert('Error al anular la factura: ' + (err.message || 'Error desconocido'));
    }
  };

  const handleRegisterAbonoForInvoice = async (invoice, amountStr) => {
    const amount = parseFloat(amountStr);
    if (isNaN(amount) || amount <= 0) {
      alert('Por favor, ingresa un monto válido a abonar.');
      return;
    }
    if (amount > invoice.saldo_pendiente) {
      alert('El monto del abono no puede superar el saldo pendiente de la factura.');
      return;
    }

    const client = getClient();
    if (!client) return;

    try {
      const empresa_id = getEmpresaId();
      const user = JSON.parse(localStorage.getItem('user_session'));
      const method = invoiceAbonoMethodMap[invoice.id] || 'efectivo';

      // Update credit balance
      const newSaldo = invoice.saldo_pendiente - amount;
      const { error: updateErr } = await client
        .from('cuentas_por_cobrar')
        .update({ saldo_pendiente: Math.max(0, newSaldo) })
        .eq('id', invoice.id);

      if (updateErr) throw updateErr;

      // Register payment details in database
      const { error: paymentErr } = await client.from('pagos_credito').insert([{
        empresa_id,
        cuenta_cobrar_id: invoice.id,
        monto: amount,
        fecha: new Date().toISOString().split('T')[0],
        usuario_id: user.id,
        metodo_pago: method,
        caja_id: cajaSesion ? cajaSesion.caja_id : null,
        sesion_id: cajaSesion ? cajaSesion.id : null
      }]);

      if (paymentErr) throw paymentErr;

      // Register payment in cash registry log
      const { error: auditErr } = await client.from('movimientos_caja').insert([{
        empresa_id,
        sesion_id: cajaSesion ? cajaSesion.id : null,
        caja_id: cajaSesion ? cajaSesion.caja_id : null,
        usuario_id: user.id,
        tipo: 'ABONO',
        monto: amount,
        observaciones: `Cobro de crédito Factura #${invoice.venta?.factura_numero || ''} (${method.toUpperCase()})`
      }]);

      if (auditErr) throw auditErr;

      // Log in general audit table
      await client.from('auditoria').insert([{
        empresa_id,
        usuario_id: user.id,
        accion: newSaldo <= 0 ? 'PAGO TOTAL CRÉDITO' : 'ABONO CRÉDITO',
        modulo: 'Créditos',
        registro_afectado: invoice.id,
        detalle_completo: `Abono de $${amount.toFixed(2)} a factura #${invoice.venta?.factura_numero || ''}. Método: ${method.toUpperCase()}. Saldo anterior: $${invoice.saldo_pendiente.toFixed(2)}, nuevo saldo: $${Math.max(0, newSaldo).toFixed(2)}. Cobrador: ${user.nombre || user.email}. Vendedor original: ${invoice.venta?.usuario?.nombre || 'Desconocido'}`
      }]);

      alert('Abono registrado con éxito a la factura.');
      setInvoiceAbonoMap(prev => ({ ...prev, [invoice.id]: '' }));
      loadShiftDetails(cajaSesion.id);
    } catch (err) {
      console.error('Error al registrar abono:', err);
      if (err.message) console.error('Mensaje:', err.message);
      if (err.code) console.error('Código:', err.code);
      alert('Error registrando el abono. Revisa la consola.');
    }
  };

  // Generate Estado de Cuenta PDF for a client
  const generateEstadoCuentaPDF = (creditClient) => {
    if (!creditClient || !creditClient.invoices) return;

    const totalOriginal = creditClient.invoices.reduce((s, inv) => s + (inv.monto_total || 0), 0);
    const totalPendiente = creditClient.invoices.reduce((s, inv) => s + (inv.saldo_pendiente || 0), 0);
    const totalAbonado = totalOriginal - totalPendiente;

    const invoiceRows = creditClient.invoices.map(inv => `
      <tr>
        <td style="padding:4px 8px;border-bottom:1px solid #eee;">#${inv.venta?.factura_numero || inv.venta_id?.substring(0,8) || 'N/A'}</td>
        <td style="padding:4px 8px;border-bottom:1px solid #eee;">${inv.venta?.fecha || inv.creado_en?.split('T')[0] || 'N/A'}</td>
        <td style="padding:4px 8px;border-bottom:1px solid #eee;text-align:right;">$${(inv.monto_total || 0).toFixed(2)}</td>
        <td style="padding:4px 8px;border-bottom:1px solid #eee;text-align:right;">$${((inv.monto_total || 0) - (inv.saldo_pendiente || 0)).toFixed(2)}</td>
        <td style="padding:4px 8px;border-bottom:1px solid #eee;text-align:right;font-weight:700;color:#B91C1C;">$${(inv.saldo_pendiente || 0).toFixed(2)}</td>
      </tr>
    `).join('');

    const html = `
      <html>
        <head>
          <title>Estado de Cuenta - ${creditClient.cliente?.nombre || 'Cliente'}</title>
          <style>
            @page { size: A4; margin: 15mm; }
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #333; margin: 0; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            .header h1 { font-size: 18px; margin: 0; }
            .header p { font-size: 12px; color: #666; margin: 4px 0 0; }
            .client-info { margin: 15px 0; padding: 10px; background: #f7f7f7; border-radius: 4px; }
            .client-info p { margin: 2px 0; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
            th { background: #333; color: #fff; padding: 6px 8px; text-align: left; }
            th:nth-child(3), th:nth-child(4), th:nth-child(5) { text-align: right; }
            .totals { margin-top: 20px; text-align: right; font-size: 14px; }
            .totals div { margin: 4px 0; }
            .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            ${displayConfig.logo_url ? `<img src="${displayConfig.logo_url}" style="max-width:100px;max-height:50px;object-fit:contain;margin-bottom:8px;" />` : ''}
            <h1>ESTADO DE CUENTA</h1>
            <p>Fecha de emisión: ${new Date().toLocaleDateString('es-PA')}</p>
          </div>

          <div class="client-info">
            <p><strong>Cliente:</strong> ${creditClient.cliente?.nombre || 'N/A'}</p>
            <p><strong>Cédula:</strong> ${creditClient.cliente?.cedula || 'N/A'}</p>
            <p><strong>Teléfono:</strong> ${creditClient.cliente?.telefono || 'N/A'}</p>
          </div>

          <table>
            <thead>
              <tr>
                <th>Factura</th>
                <th>Fecha</th>
                <th>Monto Original</th>
                <th>Abonado</th>
                <th>Saldo Pendiente</th>
              </tr>
            </thead>
            <tbody>
              ${invoiceRows}
            </tbody>
          </table>

          <div class="totals">
            <div><strong>Total Original:</strong> $${totalOriginal.toFixed(2)}</div>
            <div><strong>Total Abonado:</strong> $${totalAbonado.toFixed(2)}</div>
            <div style="font-size:16px;color:#B91C1C;"><strong>Saldo Pendiente Total:</strong> $${totalPendiente.toFixed(2)}</div>
          </div>

          <div class="footer">
            <p>Este documento es un estado de cuenta generado automáticamente.</p>
          </div>
        </body>
      </html>
    `;

    const w = window.open('', '_blank', 'width=800,height=900');
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };

  // Print a single credit invoice ticket
  const handlePrintCreditInvoice = async (invoice) => {
    const client = getClient();
    if (!client) return;

    try {
      // Fetch sale details for this invoice
      const { data: saleData, error: saleErr } = await client
        .from('ventas')
        .select('*')
        .eq('id', invoice.venta_id)
        .maybeSingle();
      if (saleErr) throw saleErr;

      const { data: details, error: detErr } = await client
        .from('detalle_ventas')
        .select('*, producto:productos(nombre, codigo)')
        .eq('venta_id', invoice.venta_id);
      if (detErr) throw detErr;

      let abonosSum = 0;
      const { data: payments } = await client
        .from('pagos_credito')
        .select('monto')
        .eq('cuenta_cobrar_id', invoice.id);
      
      abonosSum = (payments || []).reduce((sum, p) => sum + (parseFloat(p.monto) || 0), 0);

      if (saleData) {
        const saleWithDetails = {
          ...saleData,
          detalles: details || [],
          creditRecord: invoice,
          abonosTotal: abonosSum
        };
        setPrintTarget(saleWithDetails);
        setIsPrintModalOpen(true);
      } else {
        alert('No se encontró la venta asociada a esta factura.');
      }
    } catch (err) {
      console.error('Error al cargar factura de crédito:', err);
      alert('Error cargando la factura.');
    }
  };

  const handleUpdateClient = async (e) => {
    e.preventDefault();
    if (isSubmittingClient) return;
    const client = getClient();
    if (!client || !editingClient) return;

    setIsSubmittingClient(true);
    try {
      const { error } = await client
        .from('clientes')
        .update({
          nombre: editingClient.nombre,
          telefono: editingClient.telefono,
          cedula: editingClient.cedula,
          direccion: editingClient.direccion
        })
        .eq('id', editingClient.id);

      if (error) throw error;

      alert('Cliente actualizado correctamente.');
      setEditingClient(null);
      loadData();
    } catch (err) {
      console.error('Error al actualizar cliente:', err);
      alert('Error al actualizar cliente.');
    } finally {
      setIsSubmittingClient(false);
    }
  };

  const handleDeleteClient = async (clientId) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este cliente?')) return;
    const client = getClient();
    if (!client) return;

    try {
      const { error } = await client
        .from('clientes')
        .delete()
        .eq('id', clientId);

      if (error) throw error;

      alert('Cliente eliminado correctamente.');
      loadData();
    } catch (err) {
      console.error('Error al eliminar cliente:', err);
      alert('Error al eliminar cliente.');
    }
  };

  // Cierre de caja operations
  const calculateCierreReport = () => {
    if (!cajaSesion) return null;
    
    // Sum shift sales
    let efectivoSales = 0;
    let yappySales = 0;
    let transferSales = 0;
    let cardSales = 0;
    let creditSales = 0;

    shiftSales.forEach(s => {
      // Exclude cancelled/refunded sales
      if (s.estado === 'ANULADA') return;

      if (Array.isArray(s.metodo_pago_detalles)) {
        s.metodo_pago_detalles.forEach(pay => {
          const m = pay.metodo?.toLowerCase();
          const amt = parseFloat(pay.monto) || 0;
          if (m === 'efectivo') efectivoSales += amt;
          else if (m === 'yappy') yappySales += amt;
          else if (m === 'transferencia' || m === 'transfer') transferSales += amt;
          else if (m === 'tarjeta' || m === 'card') cardSales += amt;
          else if (m === 'credito' || m === 'credit') creditSales += amt;
        });
      } else {
        // Fallback for older unstructured records
        efectivoSales += s.total;
      }
    });

    // Sum shift payments (abonos) collected
    let efectivoAbonos = 0;
    let yappyAbonos = 0;
    let transferAbonos = 0;
    let cardAbonos = 0;

    shiftAbonos.forEach(ab => {
      const m = ab.metodo_pago?.toLowerCase() || 'efectivo';
      const amt = parseFloat(ab.monto) || 0;
      if (m === 'efectivo') efectivoAbonos += amt;
      else if (m === 'yappy') yappyAbonos += amt;
      else if (m === 'transferencia' || m === 'transfer') transferAbonos += amt;
      else if (m === 'tarjeta' || m === 'card') cardAbonos += amt;
    });

    const expensesTotal = shiftExpenses.reduce((sum, e) => sum + (e.monto || 0), 0);
    const expectedCash = cajaSesion.monto_apertura + efectivoSales + efectivoAbonos - expensesTotal;

    // Conteo fisico
    let countedCash = 0;
    Object.entries(coinCounts).forEach(([coinVal, count]) => {
      countedCash += parseFloat(coinVal) * (parseInt(count) || 0);
    });
    Object.entries(billCounts).forEach(([billVal, count]) => {
      countedCash += parseFloat(billVal) * (parseInt(count) || 0);
    });

    const diff = countedCash - expectedCash;

    return {
      apertura: cajaSesion.monto_apertura,
      efectivoSales,
      yappySales,
      transferSales,
      cardSales,
      creditSales,
      efectivoAbonos,
      yappyAbonos,
      transferAbonos,
      cardAbonos,
      totalAbonos: efectivoAbonos + yappyAbonos + transferAbonos + cardAbonos,
      gastos: expensesTotal,
      efectivoEsperado: expectedCash,
      efectivoContado: countedCash,
      diferencia: diff
    };
  };

  const getAggregatedCredits = () => {
    const clientsMap = {};
    shiftCredits.forEach(c => {
      if (c.saldo_pendiente <= 0) return;
      const cid = c.cliente_id;
      if (!clientsMap[cid]) {
        clientsMap[cid] = {
          cliente: c.cliente,
          cliente_id: cid,
          totalPendiente: 0,
          invoicesCount: 0,
          invoices: []
        };
      }
      clientsMap[cid].totalPendiente += c.saldo_pendiente;
      clientsMap[cid].invoicesCount += 1;
      clientsMap[cid].invoices.push(c);
    });
    return Object.values(clientsMap);
  };

  const handleExportCredits = () => {
    if (shiftCredits.length === 0) {
      alert('No hay créditos pendientes para exportar.');
      return;
    }
    
    let csvContent = "\uFEFF"; // UTF-8 BOM to ensure proper character encoding in Excel
    csvContent += "Cliente,Teléfono,Factura,Fecha Préstamo,Fecha Vencimiento,Monto Total,Saldo Pendiente\n";
    
    shiftCredits.forEach(c => {
      if (c.saldo_pendiente <= 0) return;
      const clienteNombre = c.cliente?.nombre || 'Desconocido';
      const clienteTelefono = c.cliente?.telefono || 'N/A';
      const facturaNum = c.venta?.factura_numero || 'N/A';
      const fecha = c.fecha_prestamo || (c.creado_en ? c.creado_en.split('T')[0] : 'N/A');
      const vencimiento = c.fecha_vencimiento || 'N/A';
      const montoTotal = c.monto_total || 0;
      const saldoPendiente = c.saldo_pendiente || 0;
      
      const cleanName = clienteNombre.replace(/"/g, '""');
      const cleanPhone = clienteTelefono.replace(/"/g, '""');
      
      csvContent += `"${cleanName}","${cleanPhone}","${facturaNum}","${fecha}","${vencimiento}",${montoTotal.toFixed(2)},${saldoPendiente.toFixed(2)}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `creditos_detallados_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintCierre = (report, sesion) => {
    const user = JSON.parse(localStorage.getItem('user_session')) || {};
    const userName = user.nombre || user.email || 'N/A';
    const commerceName = displayConfig.nombre_comercial || 'FOCA POS';
    const ruc = displayConfig.ruc ? `RUC: ${displayConfig.ruc}` : '';
    const direccion = displayConfig.direccion || '';
    const telefono = displayConfig.telefono ? `Tel: ${displayConfig.telefono}` : '';
    const logoUrl = displayConfig.logo_url || '';

    const coinsList = Object.entries(coinCounts)
      .filter(([_, count]) => parseInt(count) > 0)
      .map(([val, count]) => `<tr><td>$${val} x ${count}</td><td style="text-align:right;">$${(parseFloat(val) * parseInt(count)).toFixed(2)}</td></tr>`)
      .join('');

    const billsList = Object.entries(billCounts)
      .filter(([_, count]) => parseInt(count) > 0)
      .map(([val, count]) => `<tr><td>$${val} x ${count}</td><td style="text-align:right;">$${(parseFloat(val) * parseInt(count)).toFixed(2)}</td></tr>`)
      .join('');

    const expensesList = shiftExpenses
      .map(exp => `<tr><td>${exp.motivo}</td><td style="text-align:right;">-$${exp.monto.toFixed(2)}</td></tr>`)
      .join('');

    const ticketHtml = `
      <html>
        <head>
          <title>Reporte de Cierre de Caja</title>
          <style>
            @media print {
              html, body {
                margin: 0 !important;
                padding: 0 !important;
                width: 76mm !important;
              }
            }
            @page {
              size: 80mm auto;
              margin: 0 !important;
            }
            body {
              font-family: Arial, Helvetica, sans-serif;
              width: 76mm;
              margin: 0;
              padding: 4px 6px;
              box-sizing: border-box;
              font-size: 12px;
              line-height: 1.4;
              color: #000;
            }
            .text-center { text-align: center; }
            .bold { font-weight: bold; }
            .header { margin-bottom: 15px; }
            .divider { border-top: 1px dashed #000; margin: 8px 0; }
            table { width: 100%; border-collapse: collapse; }
            td { padding: 2px 0; vertical-align: top; }
            .total-row { font-weight: bold; font-size: 13px; }
          </style>
        </head>
        <body>
          <div class="text-center header">
            ${logoUrl ? `
              <div style="background-color: #ffffff !important; display: block; margin: 0 auto 5px auto; padding: 2px; text-align: center; width: 120px;">
                <img src="${logoUrl}" style="max-width:120px; max-height:60px; object-fit:contain; background-color: #ffffff !important; display: block; margin: 0 auto;" />
              </div>
            ` : ''}
            <span class="bold" style="font-size:14px;">${commerceName}</span><br/>
            ${ruc ? `<span>${ruc}</span><br/>` : ''}
            ${direccion ? `<span>${direccion}</span><br/>` : ''}
            ${telefono ? `<span>${telefono}</span><br/>` : ''}
          </div>
          <div class="divider"></div>
          <div class="text-center bold" style="font-size: 13px; margin: 5px 0;">
            REPORTE DE CIERRE DE CAJA
          </div>
          <div class="divider"></div>
          <div>
            <b>ID Sesión:</b> ${sesion.id}<br/>
            <b>Cajero:</b> ${userName}<br/>
            <b>Apertura:</b> ${new Date(sesion.fecha_apertura).toLocaleString()}<br/>
            <b>Cierre:</b> ${new Date().toLocaleString()}<br/>
          </div>
          <div class="divider"></div>
          <table>
            <tr><td><b>Monto Apertura:</b></td><td style="text-align:right;">$${report.apertura.toFixed(2)}</td></tr>
            <tr class="total-row"><td>Ventas del Turno</td><td></td></tr>
            <tr><td> - Efectivo:</td><td style="text-align:right;">$${report.efectivoSales.toFixed(2)}</td></tr>
            <tr><td> - Yappy:</td><td style="text-align:right;">$${report.yappySales.toFixed(2)}</td></tr>
            <tr><td> - Transferencia:</td><td style="text-align:right;">$${report.transferSales.toFixed(2)}</td></tr>
            <tr><td> - Tarjeta:</td><td style="text-align:right;">$${report.cardSales.toFixed(2)}</td></tr>
            <tr><td> - Crédito:</td><td style="text-align:right;">$${report.creditSales.toFixed(2)}</td></tr>
            <tr class="total-row"><td>Total Ventas:</td><td style="text-align:right;">$${(report.efectivoSales + report.yappySales + report.transferSales + report.cardSales + report.creditSales).toFixed(2)}</td></tr>
          </table>

          ${report.totalAbonos > 0 ? `
            <div class="divider"></div>
            <table>
              <tr class="total-row"><td>Cobros de Créditos (Abonos)</td><td></td></tr>
              ${report.efectivoAbonos > 0 ? `<tr><td> - Efectivo:</td><td style="text-align:right;">$${report.efectivoAbonos.toFixed(2)}</td></tr>` : ''}
              ${report.yappyAbonos > 0 ? `<tr><td> - Yappy:</td><td style="text-align:right;">$${report.yappyAbonos.toFixed(2)}</td></tr>` : ''}
              ${report.transferAbonos > 0 ? `<tr><td> - Transferencia:</td><td style="text-align:right;">$${report.transferAbonos.toFixed(2)}</td></tr>` : ''}
              ${report.cardAbonos > 0 ? `<tr><td> - Tarjeta:</td><td style="text-align:right;">$${report.cardAbonos.toFixed(2)}</td></tr>` : ''}
              <tr class="bold"><td>Total Cobros:</td><td style="text-align:right;">$${report.totalAbonos.toFixed(2)}</td></tr>
            </table>
          ` : ''}
          
          ${shiftExpenses.length > 0 ? `
            <div class="divider"></div>
            <table>
              <tr class="total-row"><td colspan="2">Gastos / Salidas</td></tr>
              ${expensesList}
              <tr class="total-row"><td>Total Gastos:</td><td style="text-align:right;">-$${report.gastos.toFixed(2)}</td></tr>
            </table>
          ` : ''}

          <div class="divider"></div>
          <table>
            <tr><td><b>Efectivo Esperado:</b></td><td style="text-align:right; font-weight:bold;">$${report.efectivoEsperado.toFixed(2)}</td></tr>
            <tr><td><b>Efectivo Contado:</b></td><td style="text-align:right; font-weight:bold;">$${report.efectivoContado.toFixed(2)}</td></tr>
            <tr class="total-row" style="font-size:14px;">
              <td>DIFERENCIA:</td>
              <td style="text-align:right;">$${report.diferencia.toFixed(2)}</td>
            </tr>
            <tr>
              <td colspan="2" style="text-align:center; font-style:italic; font-weight:bold;">
                (${report.diferencia === 0 ? 'Caja Cuadrada / Correcta' : report.diferencia > 0 ? 'Sobrante' : 'Faltante'})
              </td>
            </tr>
          </table>

          ${coinsList || billsList ? `
            <div class="divider"></div>
            <div class="bold text-center">DESGLOSE DE CONTEO FÍSICO</div>
            <div class="divider"></div>
            ${billsList ? `
              <table>
                <tr class="bold"><td colspan="2">Billetes</td></tr>
                ${billsList}
              </table>
            ` : ''}
            ${coinsList ? `
              <table style="margin-top: 5px;">
                <tr class="bold"><td colspan="2">Monedas</td></tr>
                ${coinsList}
              </table>
            ` : ''}
          ` : ''}

          <div class="divider" style="margin-top: 30px;"></div>
          <div class="text-center" style="margin-top: 30px;">
            ___________________________<br/>
            Firma Cajero/Responsable
          </div>
          <div style="margin-top: 20px; text-align:center; font-size:9px; color:#555;">
            Foca POS - Terminal de Cierre de Caja
          </div>
          <!-- Extra spacing past print head for clean tear off -->
          <div style="height: 50px;"></div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
                window.close();
              }, 300);
            };
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=320,height=600');
    printWindow.document.write(ticketHtml);
    printWindow.document.close();
    printWindow.focus();
  };

  const handleCierreSubmit = async () => {
    const client = getClient();
    if (!client || !cajaSesion) return;

    const report = calculateCierreReport();

    try {
      const { error } = await client
        .from('sesiones_caja')
        .update({
          monto_cierre: report.efectivoContado,
          monto_efectivo_esperado: report.efectivoEsperado,
          monto_efectivo_contado: report.efectivoContado,
          diferencia: report.diferencia,
          estado: 'CERRADA',
          fecha_cierre: new Date().toISOString()
        })
        .eq('id', cajaSesion.id);

      if (error) throw error;

      setCierreReport(report);
      handlePrintCierre(report, cajaSesion);

      alert('Caja cerrada con éxito. La sesión se cerrará automáticamente.');
      localStorage.removeItem('caja_sesion');
      localStorage.removeItem('user_session');
      setCajaSesion(null);
      navigate('/registro');
    } catch (err) {
      console.error(err);
      alert('Error cerrando la caja.');
    }
  };

  return (
    <div className="pos-root-container" style={{ padding: '1rem', height: '100vh', maxHeight: '100vh', width: '100vw', maxWidth: '100vw', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--admin-bg)', boxSizing: 'border-box', overflow: 'hidden' }}>
      <style>{`
        html, body, #root {
          height: 100vh;
          max-height: 100vh;
          overflow: hidden;
          margin: 0;
          padding: 0;
        }
        @media (max-width: 1024px) {
          .pos-root-container {
            height: 100vh !important;
            max-height: 100vh !important;
            overflow: hidden !important;
            padding: 1rem !important;
          }
          .pos-main-layout {
            grid-template-columns: 1fr 320px !important;
            overflow: hidden !important;
          }
          .pos-main-layout > div {
            overflow: hidden !important;
          }
          .pos-main-layout > div:nth-child(3) {
            grid-column: span 2 !important;
            margin-top: 0.5rem !important;
            max-height: 280px !important;
            overflow: auto !important;
          }
        }
        @media (max-width: 768px) {
          .pos-header {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 1rem !important;
          }
          .pos-header > div:nth-child(2) {
            width: 100% !important;
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 0.5rem !important;
          }
          .pos-main-layout {
            grid-template-columns: 1fr !important;
          }
          .pos-main-layout > div {
            max-height: none !important;
          }
          .pos-main-layout > div:nth-child(3) {
            grid-column: span 1 !important;
          }
        }
      `}</style>
      
      {/* Header */}
      <div className="pos-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexShrink: 0 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 700, color: 'var(--admin-text)' }}>POS Terminal / Caja</h1>
          {cajaSesion && (
            <div style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)', marginTop: '0.25rem' }}>
              Sesión iniciada: {new Date(cajaSesion.fecha_apertura).toLocaleDateString()} {new Date(cajaSesion.fecha_apertura).toLocaleTimeString()} | Base: ${cajaSesion.monto_apertura.toFixed(2)}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {cajaSesion ? (
            <span className="status-badge status-activo">Caja Abierta</span>
          ) : (
            <span className="status-badge status-inactivo">Caja Cerrada</span>
          )}
          {cajaSesion && (
            <button 
              className="btn-primary" 
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: '38px', padding: '0 1rem', background: 'linear-gradient(135deg, #e91e8c, #c2006e)', border: 'none' }}
              onClick={() => window.open(`/cliente-display?caja_id=${cajaSesion.id}`, '_blank')}
            >
              Pantalla Cliente
            </button>
          )}
          <button 
            className="btn-secondary" 
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: '38px', padding: '0 1rem' }}
            onClick={() => setIsOptionsOpen(true)}
          >
            <Settings size={18} />
            Opciones
          </button>
          <button 
            className="btn-secondary" 
            style={{ height: '38px', padding: '0 1rem' }}
            onClick={() => {
              localStorage.removeItem('user_session');
              navigate('/registro');
            }}
          >
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Main 3-Column Layout */}
      <div className="pos-main-layout" style={{ display: 'grid', gridTemplateColumns: '1fr 380px 320px', gap: '1rem', flex: 1, overflow: 'hidden', minHeight: 0 }}>
        
        {/* Column 1: Catalog */}
        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%', minHeight: 0, position: 'relative' }}>

          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexShrink: 0 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={18} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
              <input 
                type="text" 
                className="form-input" 
                placeholder="Buscar por nombre, código..." 
                style={{ paddingLeft: '2.25rem', height: '38px' }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select 
              className="form-select" 
              style={{ width: '130px', height: '38px' }}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">Categorías</option>
              {categorias.map(c => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowOnlyFavorites(prev => !prev)}
              style={{ 
                height: '38px', 
                padding: '0 0.75rem', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.35rem', 
                backgroundColor: showOnlyFavorites ? '#fef08a' : 'white', 
                borderColor: showOnlyFavorites ? '#facc15' : 'var(--admin-border)',
                color: showOnlyFavorites ? '#a16207' : 'var(--admin-text)',
                fontWeight: 600
              }}
            >
              <Star size={16} fill={showOnlyFavorites ? '#facc15' : 'none'} color={showOnlyFavorites ? '#a16207' : 'currentColor'} />
              <span>Favs</span>
            </button>
          </div>

          <div style={{ flex: 1, height: 'calc(100vh - 180px)', minHeight: 0, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', alignContent: 'start', gap: '0.75rem', paddingBottom: '2rem' }}>
            {isLoading ? (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem' }}>Cargando catálogo...</div>
            ) : filteredItems.length === 0 ? (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>No se encontraron artículos.</div>
            ) : (
              filteredItems.map(item => {
                const isFav = favorites.includes(item.id);
                return (
                  <div 
                    key={item.id} 
                    className="card" 
                    style={{ 
                      cursor: 'pointer', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      justifyContent: 'space-between',
                      padding: '0.75rem',
                      border: '1px solid var(--admin-border)',
                      position: 'relative',
                      height: '150px'
                    }}
                    onClick={() => handleSelectItem(item)}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(item.id);
                      }}
                      style={{
                        position: 'absolute',
                        top: '0.35rem',
                        left: '0.35rem',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                        color: isFav ? '#eab308' : '#cbd5e1',
                        zIndex: 10
                      }}
                      title="Marcar como favorito"
                    >
                      <Star size={16} fill={isFav ? '#eab308' : 'none'} />
                    </button>

                    {item.isCombo && (
                      <span style={{ 
                        position: 'absolute', 
                        top: '0.35rem', 
                        right: '0.35rem', 
                        backgroundColor: 'var(--admin-primary)', 
                        color: 'white', 
                        fontSize: '0.65rem', 
                        padding: '0.1rem 0.35rem', 
                        borderRadius: '0.2rem',
                        fontWeight: 600
                      }}>
                        COMBO
                      </span>
                    )}
                  
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                    {item.imagen_url ? (
                      <img src={item.imagen_url} alt={item.nombre} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '0.35rem' }} />
                    ) : (
                      <div style={{ width: '50px', height: '50px', borderRadius: '0.35rem', backgroundColor: 'rgba(0,0,0,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--admin-text-muted)' }}>
                        {item.isCombo ? <Layers size={22} /> : <Package size={22} />}
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.8rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '2.2rem', lineHeight: '1.1rem' }}>
                      {item.nombre}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem' }}>
                      <span style={{ fontWeight: 700, color: 'var(--admin-primary)', fontSize: '0.85rem' }}>${parseFloat(item.precio_venta).toFixed(2)}</span>
                      {!item.isCombo && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--admin-text-muted)' }}>
                          Stock: {item.controla_inventario === false ? '∞ (Indefinido)' : item.stock}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
            )}
          </div>
        </div>

        {/* Column 2: Cart */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', border: '1px solid var(--admin-border)', overflow: 'hidden', padding: 0 }}>
          <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'rgba(0,0,0,0.01)' }}>
            <ShoppingCart size={18} />
            <h4 style={{ margin: 0, fontWeight: 600 }}>Carrito de Ventas</h4>
          </div>

          {editingVentaId && (
            <div style={{ padding: '0.5rem 0.75rem', backgroundColor: '#fef3c7', borderBottom: '1px solid #f59e0b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#92400e' }}>
                ✏️ Editando Factura #{editingVentaNumber}
              </span>
              <button 
                type="button" 
                onClick={() => {
                  setCart([]);
                  setEditingVentaId(null);
                  setEditingVentaNumber(null);
                  setSelectedCheckoutClient(null);
                }} 
                style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem', backgroundColor: '#d97706', color: 'white', border: 'none', borderRadius: '0.25rem', cursor: 'pointer' }}
              >
                Cancelar
              </button>
            </div>
          )}

          <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--admin-text-muted)', marginTop: '4rem', fontSize: '0.85rem' }}>El carrito está vacío.</div>
            ) : (
              cart.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--admin-border)', paddingBottom: '0.5rem' }}>
                  <div style={{ flex: 1, paddingRight: '0.5rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{item.nombre}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                      ${item.precio.toFixed(2)} c/u | Pres: {item.presentacionNombre || 'Unidad'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <button className="btn-secondary" style={{ padding: '0.1rem 0.4rem', height: 'auto', fontSize: '0.8rem' }} onClick={() => handleChangeQty(idx, -1)}>-</button>
                    <input 
                      type="text" 
                      inputMode="numeric" 
                      className="form-input" 
                      style={{ width: '45px', height: '28px', textAlign: 'center', padding: 0, fontSize: '0.85rem' }} 
                      value={item.qty} 
                      onChange={(e) => handleSetQty(idx, parseInt(e.target.value) || 0)}
                    />
                    <button className="btn-secondary" style={{ padding: '0.1rem 0.4rem', height: 'auto', fontSize: '0.8rem' }} onClick={() => handleChangeQty(idx, 1)}>+</button>
                    <button className="btn-icon delete" style={{ padding: '0.2rem' }} onClick={() => handleRemoveFromCart(idx)}><Trash2 size={15} /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Summary */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', border: '1px solid var(--admin-border)', padding: '1rem', justifyContent: 'space-between' }}>
          <div>
            <h4 style={{ margin: '0 0 1rem 0', fontWeight: 600, borderBottom: '1px solid var(--admin-border)', paddingBottom: '0.5rem' }}>Resumen de Compra</h4>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
              <span>Subtotal:</span>
              <span>${totals.subtotal.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
              <span>ITBMS:</span>
              <span>${totals.tax.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.85rem' }}>
              <span>Descuentos:</span>
              <span style={{ color: 'var(--admin-success)', fontWeight: 600 }}>-${totals.discount.toFixed(2)}</span>
            </div>

            {/* Discount Inputs */}
            <div style={{ borderTop: '1px solid var(--admin-border)', borderBottom: '1px solid var(--admin-border)', paddingTop: '0.5rem', paddingBottom: '0.5rem', marginBottom: '0.5rem', marginTop: '0.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem', color: 'var(--admin-text-muted)' }}>Descuento</label>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <select 
                  className="form-input" 
                  value={discountType} 
                  onChange={(e) => {
                    setDiscountType(e.target.value);
                    setDiscountValue(0);
                  }}
                  style={{ width: '65px', height: '30px', padding: '0.2rem', fontSize: '0.8rem' }}
                >
                  <option value="porcentaje">%</option>
                  <option value="monto">$</option>
                </select>
                <input 
                  type="number" 
                  min="0" 
                  step="any"
                  className="form-input" 
                  placeholder={discountType === 'porcentaje' ? 'Ej: 10%' : 'Ej: 5.00'} 
                  value={discountValue || ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setDiscountValue(val);
                  }}
                  style={{ flex: 1, height: '30px', padding: '0.25rem', fontSize: '0.8rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--admin-border)', paddingTop: '0.75rem', marginTop: '0.5rem', fontSize: '1.25rem', fontWeight: 700 }}>
              <span>Total:</span>
              <span style={{ color: 'var(--admin-primary)' }}>${totals.total.toFixed(2)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input 
                type="text" 
                placeholder="Espera ref (ej: Juan)" 
                className="form-input" 
                style={{ flex: 1, height: '36px' }}
                value={esperaRef}
                onChange={(e) => setEsperaRef(e.target.value)}
              />
              <button 
                className="btn-secondary" 
                style={{ height: '36px', fontSize: '0.8rem', whiteSpace: 'nowrap' }} 
                disabled={cart.length === 0}
                onClick={handleSaveVentaEspera}
              >
                Pausar
              </button>
            </div>

            <button 
              className="btn-primary" 
              style={{ width: '100%', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: 700 }}
              disabled={cart.length === 0}
              onClick={() => {
                setIsCheckoutOpen(true);
                selectPaymentMethod('efectivo');
              }}
            >
              Cobrar Venta
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

      </div>

      {/* Option presentation picker */}
      {presModalProduct && (
        <div className="modal-overlay" onClick={() => setPresModalProduct(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Seleccionar Presentación</h3>
              <button className="modal-close" onClick={() => setPresModalProduct(null)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button 
                className="btn-secondary" 
                style={{ width: '100%', justifyContent: 'space-between', display: 'flex', padding: '1rem' }}
                onClick={() => {
                  if (presModalProduct.requiere_envase) {
                    setEnvaseModalProduct(presModalProduct);
                    setEnvaseModalStep('pregunta');
                    setEnvaseSelectedPresentation(null);
                    setPresModalProduct(null);
                    return;
                  }
                  const stockCheck = checkStockAvailability(presModalProduct, 1, cart);
                  if (!stockCheck.available) {
                    alert(`${stockCheck.message}\n\n${stockCheck.detail}`);
                    return;
                  }
                  setCart(prev => [...prev, {
                    id: presModalProduct.id,
                    nombre: presModalProduct.nombre,
                    precio: parseFloat(presModalProduct.precio_venta),
                    costo: parseFloat(presModalProduct.precio_costo),
                    qty: 1,
                    isCombo: false,
                    impuesto: parseFloat(presModalProduct.impuesto) || 0,
                    product: presModalProduct
                  }]);
                  setPresModalProduct(null);
                }}
              >
                <span>Unidad Básica</span>
                <strong>${parseFloat(presModalProduct.precio_venta).toFixed(2)}</strong>
              </button>

              {(presModalProduct.presentaciones || []).map((pres, idx) => (
                <button 
                  key={idx} 
                  className="btn-primary" 
                  style={{ width: '100%', justifyContent: 'space-between', display: 'flex', padding: '1rem', height: 'auto' }}
                  onClick={() => handleSelectPresentation(presModalProduct, pres)}
                >
                  <span>{pres.nombre} (x{pres.cantidad} uds)</span>
                  <strong>${parseFloat(pres.precio).toFixed(2)}</strong>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Envase Modal */}
      {envaseModalProduct && (
        <div className="modal-overlay" onClick={() => setEnvaseModalProduct(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Control de Envases Retornables</h3>
              <button className="modal-close" onClick={() => setEnvaseModalProduct(null)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem' }}>
              {envaseModalStep === 'pregunta' && (
                <>
                  <p style={{ fontSize: '1rem', lineHeight: '1.5', textAlign: 'center', marginBottom: '1rem' }}>
                    ¿El cliente trajo envases vacíos para <strong>{envaseModalProduct.nombre}</strong>?
                  </p>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button 
                      className="btn-primary" 
                      style={{ flex: 1, padding: '1.25rem', fontSize: '1.1rem', height: 'auto', justifyContent: 'center' }}
                      onClick={() => addToCartWithEnvase(envaseModalProduct, envaseSelectedPresentation, 'DEVOLVIO_VACIOS')}
                    >
                      SÍ (Trajo vacíos)
                    </button>
                    <button 
                      className="btn-secondary" 
                      style={{ flex: 1, padding: '1.25rem', fontSize: '1.1rem', height: 'auto', justifyContent: 'center' }}
                      onClick={() => setEnvaseModalStep('opciones')}
                    >
                      NO (No trajo vacíos)
                    </button>
                  </div>
                </>
              )}

              {envaseModalStep === 'opciones' && (
                <>
                  <p style={{ fontSize: '0.95rem', color: 'var(--admin-text-muted)', marginBottom: '0.5rem' }}>
                    Selecciona una opción para continuar con la venta de <strong>{envaseModalProduct.nombre}</strong>:
                  </p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <button 
                      className="btn-primary"
                      style={{ padding: '1rem', height: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                      onClick={() => addToCartWithEnvase(envaseModalProduct, envaseSelectedPresentation, 'ENVASE_VENDIDO', 'unidad')}
                    >
                      <span>Vender Envase por Unidad</span>
                      <strong>${parseFloat(envaseModalProduct.precio_envase_unidad || 0.10).toFixed(2)}</strong>
                    </button>

                    <button 
                      className="btn-primary"
                      style={{ padding: '1rem', height: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                      onClick={() => addToCartWithEnvase(envaseModalProduct, envaseSelectedPresentation, 'ENVASE_VENDIDO', 'caja')}
                    >
                      <span>Vender Envase por Caja</span>
                      <strong>${parseFloat(envaseModalProduct.precio_envase_caja || 3.00).toFixed(2)}</strong>
                    </button>

                    <button 
                      className="btn-secondary"
                      style={{ 
                        padding: '1rem', 
                        height: 'auto', 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        backgroundColor: '#fef3c7',
                        borderColor: '#f59e0b',
                        color: '#b45309'
                      }}
                      onClick={() => { setEnvaseClientSearch(''); setEnvaseModalStep('buscar_cliente'); }}
                    >
                      <span>Prestar Envases</span>
                      <strong>Gratis (Requiere Cliente)</strong>
                    </button>

                    <button 
                      className="btn-secondary" 
                      style={{ padding: '0.75rem', height: 'auto', justifyContent: 'center' }}
                      onClick={() => setEnvaseModalStep('pregunta')}
                    >
                      Volver
                    </button>
                  </div>
                </>
              )}

              {/* STEP: buscar cliente existente para préstamo */}
              {envaseModalStep === 'buscar_cliente' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <p style={{ fontSize: '0.9rem', color: 'var(--admin-text-muted)', margin: 0 }}>
                    <strong>Préstamo de Envase:</strong> Busca un cliente registrado o registra uno nuevo.
                  </p>

                  {/* Search box */}
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Buscar por nombre, cédula o teléfono..."
                      value={envaseClientSearch}
                      onChange={(e) => setEnvaseClientSearch(e.target.value)}
                      autoFocus
                      style={{ paddingLeft: '2.25rem' }}
                    />
                    <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)', pointerEvents: 'none' }}>🔍</span>
                  </div>

                  {/* Filtered client list */}
                  <div style={{ maxHeight: '240px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem', border: '1px solid var(--admin-border)', borderRadius: '0.5rem', padding: '0.5rem' }}>
                    {(() => {
                      const term = envaseClientSearch.toLowerCase().trim();
                      const filtered = clientes.filter(c =>
                        !term ||
                        (c.nombre || '').toLowerCase().includes(term) ||
                        (c.cedula || '').toLowerCase().includes(term) ||
                        (c.telefono || '').toLowerCase().includes(term)
                      );
                      if (filtered.length === 0) return (
                        <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--admin-text-muted)', fontSize: '0.9rem' }}>No se encontraron clientes.</div>
                      );
                      return filtered.map(c => (
                        <button
                          key={c.id}
                          type="button"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.6rem 0.75rem',
                            borderRadius: '0.375rem',
                            border: '1px solid var(--admin-border)',
                            background: 'white',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background 0.15s'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                          onMouseLeave={e => e.currentTarget.style.background = 'white'}
                          onClick={() => {
                            addToCartWithEnvase(envaseModalProduct, envaseSelectedPresentation, 'ENVASE_PRESTADO', null, c.id);
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.nombre}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                              {c.cedula && <span>CI: {c.cedula}</span>}
                              {c.telefono && <span style={{ marginLeft: c.cedula ? '0.5rem' : 0 }}>📞 {c.telefono}</span>}
                            </div>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--admin-primary)', fontWeight: 700 }}>Seleccionar →</span>
                        </button>
                      ));
                    })()}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--admin-border)', paddingTop: '0.75rem' }}>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ flex: 1, height: 'auto', padding: '0.6rem', fontSize: '0.85rem' }}
                      onClick={() => { setQuickClientNombre(''); setQuickClientTelefono(''); setQuickClientCedula(''); setEnvaseModalStep('registro_cliente'); }}
                    >
                      + Registrar Nuevo Cliente
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ flex: 1, height: 'auto', padding: '0.6rem', fontSize: '0.85rem' }}
                      onClick={() => setEnvaseModalStep('opciones')}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {envaseModalStep === 'registro_cliente' && (
                <form onSubmit={handleSaveQuickClient} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <p style={{ fontSize: '0.9rem', color: 'var(--admin-text-muted)', marginBottom: '0.25rem' }}>
                    <strong>Préstamo de Envase:</strong> Registre al cliente para completar el préstamo:
                  </p>
                  
                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Nombre Completo *</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={quickClientNombre} 
                      onChange={(e) => setQuickClientNombre(e.target.value)} 
                      required 
                      placeholder="Nombre del cliente" 
                      autoFocus
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Teléfono</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={quickClientTelefono} 
                      onChange={(e) => setQuickClientTelefono(e.target.value)} 
                      placeholder="Ej: 6655-4433" 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Cédula / Identificación</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={quickClientCedula} 
                      onChange={(e) => setQuickClientCedula(e.target.value)} 
                      placeholder="Ej: 8-888-8888" 
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <button 
                      type="submit" 
                      className="btn-primary" 
                      style={{ flex: 1, height: 'auto', padding: '0.75rem' }}
                      disabled={isSavingQuickClient}
                    >
                      {isSavingQuickClient ? 'Guardando...' : 'Guardar y Prestar'}
                    </button>
                    <button 
                      type="button" 
                      className="btn-secondary" 
                      style={{ flex: 1, height: 'auto', padding: '0.75rem' }} 
                      onClick={() => setEnvaseModalStep('buscar_cliente')}
                      disabled={isSavingQuickClient}
                    >
                      ← Volver a Buscar
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (() => {
        const totalPaid = selectedCheckoutMethod === 'mixto'
          ? Object.values(paymentMethods).reduce((sum, v) => sum + (parseFloat(v) || 0), 0)
          : (selectedCheckoutMethod === 'efectivo'
              ? (parseFloat(paymentMethods.efectivo) || 0)
              : (parseFloat(paymentMethods[selectedCheckoutMethod]) || 0));

        const pendingBalance = Math.max(0, totals.total - totalPaid);

        return (
          <div className="modal-overlay" onClick={() => setIsCheckoutOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', width: '95%' }}>
              <div className="modal-header">
                <h3>Confirmar Pago</h3>
                <button className="modal-close" onClick={() => setIsCheckoutOpen(false)}><X size={20} /></button>
              </div>
              
              <form onSubmit={handleCheckoutSubmit}>
                <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ textAlign: 'center', backgroundColor: '#f9fafb', padding: '1.25rem', borderRadius: '0.75rem', border: '1px solid #e5e7eb' }}>
                    <div style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6b7280', fontWeight: 700 }}>Total a Pagar</div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--admin-primary)', marginTop: '0.25rem', fontFamily: 'monospace' }}>
                      ${totals.total.toFixed(2)}
                    </div>
                  </div>

                  {/* Cliente Selector (General) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontWeight: 700, color: '#374151', fontSize: '0.85rem' }}>
                      Asociar Cliente {cart.some(item => item.envaseAction === 'ENVASE_PRESTADO') && <span style={{ color: '#dc2626' }}>(Obligatorio por préstamo de envases)</span>}
                    </label>
                    <select
                      className="form-select"
                      value={selectedCheckoutClient}
                      onChange={(e) => setSelectedCheckoutClient(e.target.value)}
                      style={{ padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db', width: '100%' }}
                    >
                      <option value="">Consumidor Final (Opcional)</option>
                      {clientes.map(c => (
                        <option key={c.id} value={c.id}>{c.nombre} ({c.cedula || 'Sin ID'})</option>
                      ))}
                    </select>

                    {/* Pending envases warning */}
                    {selectedCheckoutClient && envasesPendientesCliente.length > 0 && (
                      <div style={{
                        backgroundColor: '#fffbeb',
                        border: '1px solid #f59e0b',
                        borderRadius: '0.5rem',
                        padding: '0.75rem',
                        color: '#b45309',
                        fontSize: '0.85rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem',
                        marginTop: '0.25rem'
                      }}>
                        <span style={{ fontWeight: 'bold' }}>⚠️ Este cliente tiene envases pendientes de devolución:</span>
                        <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                          {envasesPendientesCliente.map(ep => {
                            const pendientes = parseFloat(ep.cantidad_envases) - parseFloat(ep.cantidad_devuelta || 0);
                            return (
                              <li key={ep.id}>
                                {pendientes} envases de {ep.producto?.nombre || 'Producto desconocido'}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Payment Methods selector grid */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#4b5563', marginBottom: '0.5rem' }}>Método de Pago</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                      {[
                        { id: 'efectivo', label: 'Efectivo', icon: '💵' },
                        { id: 'yappy', label: 'Yappy', icon: '📱' },
                        { id: 'transferencia', label: 'Transferencia', icon: '🏦' },
                        { id: 'tarjeta', label: 'Tarjeta', icon: '💳' },
                        { id: 'credito', label: 'Crédito', icon: '📝' },
                        { id: 'mixto', label: 'Pago Mixto', icon: '🔄' }
                      ].map(method => (
                        <button
                          key={method.id}
                          type="button"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0.5rem',
                            borderRadius: '0.5rem',
                            border: selectedCheckoutMethod === method.id ? '2px solid var(--admin-primary)' : '1px solid #d1d5db',
                            backgroundColor: selectedCheckoutMethod === method.id ? 'rgba(233, 30, 140, 0.08)' : 'white',
                            color: selectedCheckoutMethod === method.id ? 'var(--admin-primary)' : '#374151',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onClick={() => selectPaymentMethod(method.id)}
                        >
                          <span style={{ fontSize: '1.25rem', marginBottom: '0.15rem' }}>{method.icon}</span>
                          <span style={{ fontSize: '0.8rem' }}>{method.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Context Sensitive Content */}
                  {selectedCheckoutMethod === 'efectivo' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem', border: '1px solid #e5e7eb', borderRadius: '0.5rem', backgroundColor: '#f9fafb' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, color: '#4b5563', fontSize: '0.9rem' }}>Total:</span>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>${totals.total.toFixed(2)}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <label style={{ fontWeight: 700, color: '#374151', fontSize: '0.85rem' }}>Recibido</label>
                        <input
                          type="text"
                          inputMode="decimal"
                          className="form-input"
                          placeholder="0.00"
                          style={{ fontSize: '1.5rem', padding: '0.5rem', textAlign: 'right', fontWeight: 'bold' }}
                          value={paymentMethods.efectivo}
                          onChange={(e) => setPaymentMethods(prev => ({ ...prev, efectivo: e.target.value }))}
                          autoFocus
                        />
                      </div>
                      
                      <div>
                        <span style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>Botones Rápidos</span>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          {getFastCashButtons(totals.total).map(val => (
                            <button
                              key={val}
                              type="button"
                              className="btn-secondary"
                              style={{ flex: 1, padding: '0.5rem 0.25rem', fontWeight: 700, fontSize: '0.9rem' }}
                              onClick={() => setPaymentMethods(prev => ({ ...prev, efectivo: val.toFixed(2) }))}
                            >
                              ${val}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', backgroundColor: '#ecfdf5', borderRadius: '0.25rem', color: '#047857', fontWeight: 700, fontSize: '1rem', border: '1px solid #a7f3d0' }}>
                        <span>Cambio:</span>
                        <span>
                          ${Math.max(0, (parseFloat(paymentMethods.efectivo) || 0) - totals.total).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedCheckoutMethod === 'yappy' && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', padding: '1rem', border: '1px solid #e5e7eb', borderRadius: '0.5rem', backgroundColor: '#f9fafb' }}>
                      {displayConfig.yappy_qr_url ? (
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontWeight: 600, fontSize: '0.8rem', color: '#4b5563', marginBottom: '0.25rem' }}>Escanee el QR para pagar</div>
                          <img 
                            src={displayConfig.yappy_qr_url} 
                            alt="QR Yappy" 
                            style={{ width: '150px', height: '150px', objectFit: 'contain', border: '1px solid #e5e7eb', borderRadius: '0.5rem', padding: '0.25rem', backgroundColor: '#fff' }} 
                          />
                        </div>
                      ) : (
                        <div style={{ color: '#ef4444', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center' }}>
                          QR de Yappy no configurado en los ajustes de la empresa.
                        </div>
                      )}
                      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e5e7eb', paddingTop: '0.5rem' }}>
                        <span style={{ fontWeight: 600, color: '#4b5563', fontSize: '0.9rem' }}>Total:</span>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>${totals.total.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  {selectedCheckoutMethod === 'transferencia' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem', border: '1px solid #e5e7eb', borderRadius: '0.5rem', backgroundColor: '#f9fafb' }}>
                      <div style={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '0.5rem', padding: '0.5rem', fontSize: '0.8rem' }}>
                        <div style={{ fontWeight: 700, color: '#374151', borderBottom: '1px solid #f3f4f6', paddingBottom: '0.25rem', marginBottom: '0.25rem' }}>Datos Bancarios:</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          <div><strong>Banco:</strong> {displayConfig.transferencia_banco || 'No configurado'}</div>
                          <div><strong>Titular:</strong> {displayConfig.transferencia_titular || 'No configurado'}</div>
                          <div><strong>N° Cuenta:</strong> {displayConfig.transferencia_cuenta || 'No configurado'}</div>
                          <div><strong>Tipo Cuenta:</strong> {displayConfig.transferencia_tipo || 'No configurado'}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, color: '#4b5563', fontSize: '0.9rem' }}>Total:</span>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>${totals.total.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  {selectedCheckoutMethod === 'tarjeta' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem', border: '1px solid #e5e7eb', borderRadius: '0.5rem', backgroundColor: '#f9fafb' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, color: '#4b5563', fontSize: '0.9rem' }}>Total:</span>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>${totals.total.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  {selectedCheckoutMethod === 'credito' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem', border: '1px solid #e5e7eb', borderRadius: '0.5rem', backgroundColor: '#f9fafb' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <label style={{ fontWeight: 700, color: '#374151', fontSize: '0.85rem' }}>Seleccionar Cliente</label>
                        <select
                          className="form-select"
                          value={selectedCheckoutClient}
                          onChange={(e) => setSelectedCheckoutClient(e.target.value)}
                          style={{ padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                        >
                          <option value="">Seleccione un cliente...</option>
                          {clientes.map(c => (
                            <option key={c.id} value={c.id}>{c.nombre} ({c.cedula || 'Sin ID'})</option>
                          ))}
                        </select>
                      </div>
                      
                      {selectedCheckoutClient && (() => {
                        const clientCredits = shiftCredits.filter(sc => sc.cliente_id === selectedCheckoutClient);
                        const currentBalance = clientCredits.reduce((sum, sc) => sum + (parseFloat(sc.saldo_pendiente) || 0), 0);
                        return (
                          <div style={{ padding: '0.5rem', backgroundColor: '#eff6ff', borderRadius: '0.375rem', border: '1px solid #bfdbfe', fontSize: '0.8rem', color: '#1e40af' }}>
                            <strong>Saldo Actual a Crédito:</strong> ${currentBalance.toFixed(2)}
                          </div>
                        );
                      })()}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, color: '#4b5563', fontSize: '0.9rem' }}>Monto a Crédito:</span>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>${totals.total.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  {selectedCheckoutMethod === 'mixto' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1rem', border: '1px solid #e5e7eb', borderRadius: '0.5rem', backgroundColor: '#f9fafb' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#374151', display: 'block', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.25rem', marginBottom: '0.25rem' }}>Distribución de Pagos</span>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Efectivo ($)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            className="form-input"
                            placeholder="0.00"
                            value={paymentMethods.efectivo}
                            onChange={(e) => setPaymentMethods(prev => ({ ...prev, efectivo: e.target.value }))}
                          />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Yappy ($)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            className="form-input"
                            placeholder="0.00"
                            value={paymentMethods.yappy}
                            onChange={(e) => setPaymentMethods(prev => ({ ...prev, yappy: e.target.value }))}
                          />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Transferencia ($)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            className="form-input"
                            placeholder="0.00"
                            value={paymentMethods.transferencia}
                            onChange={(e) => setPaymentMethods(prev => ({ ...prev, transferencia: e.target.value }))}
                          />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Tarjeta ($)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            className="form-input"
                            placeholder="0.00"
                            value={paymentMethods.tarjeta}
                            onChange={(e) => setPaymentMethods(prev => ({ ...prev, tarjeta: e.target.value }))}
                          />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', gridColumn: 'span 2' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Crédito ($)</label>
                          <input
                            type="text"
                            inputMode="decimal"
                            className="form-input"
                            placeholder="0.00"
                            value={paymentMethods.credito}
                            onChange={(e) => setPaymentMethods(prev => ({ ...prev, credito: e.target.value }))}
                          />
                        </div>
                      </div>

                      {parseFloat(paymentMethods.credito) > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.25rem', borderTop: '1px dashed #d1d5db', paddingTop: '0.5rem' }}>
                          <label style={{ fontWeight: 700, color: '#374151', fontSize: '0.8rem' }}>Seleccionar Cliente (Crédito)</label>
                          <select
                            className="form-select"
                            value={selectedCheckoutClient}
                            onChange={(e) => setSelectedCheckoutClient(e.target.value)}
                            style={{ padding: '0.4rem', borderRadius: '0.375rem', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                            required
                          >
                            <option value="">Seleccione un cliente...</option>
                            {clientes.map(c => (
                              <option key={c.id} value={c.id}>{c.nombre}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Real-time Resumen siempre visible */}
                  <div style={{ borderTop: '2px dashed #e5e7eb', paddingTop: '0.75rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280' }}>Resumen de Cobro</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', textAlign: 'center' }}>
                      <div style={{ padding: '0.5rem', backgroundColor: '#f3f4f6', borderRadius: '0.375rem', border: '1px solid #e5e7eb' }}>
                        <div style={{ fontSize: '0.7rem', color: '#6b7280', fontWeight: 600 }}>Total</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700 }}>${totals.total.toFixed(2)}</div>
                      </div>
                      <div style={{ padding: '0.5rem', backgroundColor: '#ecfdf5', borderRadius: '0.375rem', border: '1px solid #a7f3d0', color: '#047857' }}>
                        <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600 }}>Pagado</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700 }}>${totalPaid.toFixed(2)}</div>
                      </div>
                      <div style={{ 
                        padding: '0.5rem', 
                        backgroundColor: pendingBalance > 0 ? '#fef2f2' : '#ecfdf5', 
                        borderRadius: '0.375rem', 
                        border: pendingBalance > 0 ? '1px solid #fca5a5' : '1px solid #a7f3d0', 
                        color: pendingBalance > 0 ? '#dc2626' : '#047857' 
                      }}>
                        <div style={{ fontSize: '0.7rem', color: pendingBalance > 0 ? '#b91c1c' : '#059669', fontWeight: 600 }}>
                          {pendingBalance > 0 ? 'Pendiente' : 'Cambio'}
                        </div>
                        <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                          ${pendingBalance > 0 ? pendingBalance.toFixed(2) : Math.max(0, totalPaid - totals.total).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {pendingBalance > 0 && (
                    <div style={{ color: '#ef4444', fontSize: '0.85rem', fontWeight: 700, textAlign: 'center', marginTop: '0.25rem' }}>
                      ⚠️ Faltan pagos por registrar (Monto pendiente: ${pendingBalance.toFixed(2)}).
                    </div>
                  )}
                </div>
                
                <div className="modal-footer">
                  <button type="button" className="btn-secondary" onClick={() => setIsCheckoutOpen(false)}>Cancelar</button>
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    style={{ 
                      opacity: (pendingBalance > 0 || isSubmittingCheckout) ? 0.5 : 1, 
                      cursor: (pendingBalance > 0 || isSubmittingCheckout) ? 'not-allowed' : 'pointer',
                      flex: 1,
                      height: '46px',
                      fontSize: '1rem',
                      fontWeight: 800
                    }}
                    disabled={pendingBalance > 0 || isSubmittingCheckout}
                  >
                    {isSubmittingCheckout ? 'REGISTRANDO...' : 'REGISTRAR VENTA'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Options Manager Modal */}
      {isOptionsOpen && (
        <div className="modal-overlay" onClick={() => setIsOptionsOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '850px', width: '95%', display: 'flex', flexDirection: 'column', height: 'min(80vh, calc(100vh - 80px))', maxHeight: '90vh' }}>
            <div className="modal-header">
              <h3>Panel de Opciones y Operaciones</h3>
              <button className="modal-close" onClick={() => setIsOptionsOpen(false)}><X size={20} /></button>
            </div>
            
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
              
              {/* Tab Selector */}
              <div style={{ width: '200px', borderRight: '1px solid var(--admin-border)', display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '0.75rem 0', overflowY: 'auto', flexShrink: 0 }}>
                <button className={`nav-link ${activeOptionTab === 'abrir_caja' ? 'active' : ''}`} onClick={() => setActiveOptionTab('abrir_caja')}>Apertura / Cierre</button>
                <button className={`nav-link ${activeOptionTab === 'ventas_turno' ? 'active' : ''}`} onClick={() => setActiveOptionTab('ventas_turno')}>Ventas del Turno</button>
                <button className={`nav-link ${activeOptionTab === 'gastos' ? 'active' : ''}`} onClick={() => setActiveOptionTab('gastos')}>Gastos</button>
                <button className={`nav-link ${activeOptionTab === 'creditos' ? 'active' : ''}`} onClick={() => setActiveOptionTab('creditos')}>Clientes Crédito</button>
                <button className={`nav-link ${activeOptionTab === 'crear_cliente' ? 'active' : ''}`} onClick={() => setActiveOptionTab('crear_cliente')}>Crear Cliente</button>
                <button className={`nav-link ${activeOptionTab === 'facturas' ? 'active' : ''}`} onClick={() => setActiveOptionTab('facturas')}>Historial Facturas</button>
                <button className={`nav-link ${activeOptionTab === 'ventas_espera' ? 'active' : ''}`} onClick={() => setActiveOptionTab('ventas_espera')}>Ventas en Espera ({ventasEspera.length})</button>
                <button className={`nav-link ${activeOptionTab === 'pantalla_cliente' ? 'active' : ''}`} onClick={() => setActiveOptionTab('pantalla_cliente')}>Pantalla Cliente</button>
                <button className={`nav-link ${activeOptionTab === 'envases' ? 'active' : ''}`} onClick={() => { setActiveOptionTab('envases'); loadEnvaseStats(); }} style={{ backgroundColor: activeOptionTab === 'envases' ? 'rgba(233,30,140,0.1)' : 'transparent', color: activeOptionTab === 'envases' ? 'var(--admin-primary)' : 'inherit' }}>🔄 Control de Envases</button>
              </div>

              {/* Tab Content */}
              <div style={{ flex: 1, padding: '1rem', overflowY: 'auto' }}>
                
                {/* 1. Open / Close Registry */}
                {activeOptionTab === 'abrir_caja' && (
                  <div>
                    {!cajaSesion ? (
                      <form onSubmit={handleOpenCaja}>
                        <h4>Apertura de Turno de Caja</h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>Configure el fondo inicial en efectivo para iniciar las ventas:</p>
                        <div className="form-group" style={{ marginTop: '1rem' }}>
                          <label className="form-label">Monto de Apertura ($)</label>
                          <input 
                            type="text" 
                            inputMode="decimal"
                            className="form-input" 
                            value={aperturaMonto} 
                            onChange={(e) => setAperturaMonto(e.target.value)} 
                            required 
                          />
                        </div>
                        <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }} disabled={isSubmittingApertura}>
                          {isSubmittingApertura ? 'Abriendo...' : 'Abrir Caja'}
                        </button>
                      </form>
                    ) : (
                      <div>
                        {cierreReport ? (
                          <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.5rem' }}>
                            <h4 style={{ color: 'var(--admin-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Printer size={18} />
                              Comprobante de Cierre de Caja
                            </h4>
                            <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
                              <div><strong>Apertura:</strong> ${cierreReport.apertura.toFixed(2)}</div>
                              <div><strong>Ventas Efectivo:</strong> ${cierreReport.efectivoSales.toFixed(2)}</div>
                              <div><strong>Ventas Yappy:</strong> ${cierreReport.yappySales.toFixed(2)}</div>
                              <div><strong>Ventas Transferencia:</strong> ${cierreReport.transferSales.toFixed(2)}</div>
                              <div><strong>Ventas Tarjeta:</strong> ${cierreReport.cardSales.toFixed(2)}</div>
                              <div><strong>Ventas Crédito:</strong> ${cierreReport.creditSales.toFixed(2)}</div>
                              <div><strong>Gastos:</strong> -${cierreReport.gastos.toFixed(2)}</div>
                              <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: '0.5rem' }}><strong>Efectivo Esperado:</strong> ${cierreReport.efectivoEsperado.toFixed(2)}</div>
                              <div><strong>Efectivo Contado:</strong> ${cierreReport.efectivoContado.toFixed(2)}</div>
                              <div style={{ 
                                fontWeight: 700, 
                                color: cierreReport.diferencia === 0 ? 'var(--admin-success)' : cierreReport.diferencia > 0 ? 'var(--admin-primary)' : 'var(--admin-danger)' 
                              }}>
                                <strong>Diferencia:</strong> ${cierreReport.diferencia.toFixed(2)} ({cierreReport.diferencia === 0 ? 'Caja Correcta' : cierreReport.diferencia > 0 ? 'Sobrante' : 'Faltante'})
                              </div>
                            </div>
                            <button 
                              type="button" 
                              className="btn-secondary" 
                              style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                              onClick={() => {
                                window.print();
                              }}
                            >
                              Imprimir Comprobante
                            </button>
                          </div>
                        ) : (
                          <div>
                            <h4>Asistente de Cierre de Caja</h4>
                            
                            {cierreStep === 1 && (
                              <div>
                                <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>Paso 1: Resumen del Turno</p>
                                {(() => {
                                  const rep = calculateCierreReport();
                                  if (!rep) return null;
                                  return (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div style={{ padding: '0.75rem', backgroundColor: 'rgba(0,0,0,0.01)', borderRadius: '0.25rem', border: '1px solid var(--admin-border)' }}>
                                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Efectivo Esperado (Apertura + Ventas - Gastos)</div>
                                          <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                                            ${rep.efectivoEsperado.toFixed(2)}
                                          </div>
                                        </div>
                                        <div style={{ padding: '0.75rem', backgroundColor: 'rgba(0,0,0,0.01)', borderRadius: '0.25rem', border: '1px solid var(--admin-border)' }}>
                                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Gastos del Turno</div>
                                          <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                                            ${rep.gastos.toFixed(2)}
                                          </div>
                                        </div>
                                      </div>
                                      <div style={{ padding: '1rem', border: '1px solid var(--admin-border)', borderRadius: '0.25rem', backgroundColor: '#fcfcfc' }}>
                                        <h6 style={{ margin: '0 0 0.5rem 0' }}>Desglose de Ventas por Método:</h6>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.85rem' }}>
                                          <div><strong>Efectivo:</strong> ${rep.efectivoSales.toFixed(2)}</div>
                                          <div><strong>Yappy:</strong> ${rep.yappySales.toFixed(2)}</div>
                                          <div><strong>Transferencia:</strong> ${rep.transferSales.toFixed(2)}</div>
                                          <div><strong>Tarjeta:</strong> ${rep.cardSales.toFixed(2)}</div>
                                          <div><strong>Crédito:</strong> ${rep.creditSales.toFixed(2)}</div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })()}
                                <button className="btn-primary" style={{ marginTop: '1.5rem' }} onClick={() => setCierreStep(2)}>Siguiente: Conteo Físico</button>
                              </div>
                            )}

                            {cierreStep === 2 && (
                              <div>
                                <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>Paso 2: Conteo de Monedas y Billetes</p>
                                
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1rem' }}>
                                  <div>
                                    <h5 style={{ margin: '0 0 0.5rem 0' }}>Monedas</h5>
                                    {Object.keys(coinCounts).map(coinVal => {
                                      const count = coinCounts[coinVal];
                                      const rowTotal = parseFloat(coinVal) * (parseInt(count) || 0);
                                      return (
                                        <div key={coinVal} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', justifyContent: 'space-between' }}>
                                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1 }}>
                                            <span style={{ width: '60px', color: 'var(--admin-text)' }}>$ {coinVal}</span>
                                            <input 
                                              type="text" 
                                              inputMode="numeric" 
                                              className="form-input" 
                                              placeholder="0" 
                                              value={coinCounts[coinVal]}
                                              onChange={(e) => setCoinCounts(prev => ({ ...prev, [coinVal]: e.target.value }))}
                                              style={{ width: '70px', padding: '0.25rem 0.5rem', textAlign: 'right' }}
                                            />
                                          </div>
                                          <span style={{ minWidth: '70px', textAlign: 'right', fontSize: '0.9rem', color: 'var(--admin-text-muted)' }}>
                                            ${rowTotal.toFixed(2)}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                  <div>
                                    <h5 style={{ margin: '0 0 0.5rem 0' }}>Billetes</h5>
                                    {Object.keys(billCounts).map(billVal => {
                                      const count = billCounts[billVal];
                                      const rowTotal = parseFloat(billVal) * (parseInt(count) || 0);
                                      return (
                                        <div key={billVal} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', justifyContent: 'space-between' }}>
                                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1 }}>
                                            <span style={{ width: '60px', color: 'var(--admin-text)' }}>$ {billVal}</span>
                                            <input 
                                              type="text" 
                                              inputMode="numeric" 
                                              className="form-input" 
                                              placeholder="0" 
                                              value={billCounts[billVal]}
                                              onChange={(e) => setBillCounts(prev => ({ ...prev, [billVal]: e.target.value }))}
                                              style={{ width: '70px', padding: '0.25rem 0.5rem', textAlign: 'right' }}
                                            />
                                          </div>
                                          <span style={{ minWidth: '70px', textAlign: 'right', fontSize: '0.9rem', color: 'var(--admin-text-muted)' }}>
                                            ${rowTotal.toFixed(2)}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                {(() => {
                                  let coinsSum = 0;
                                  let billsSum = 0;
                                  Object.entries(coinCounts).forEach(([coinVal, count]) => {
                                    coinsSum += parseFloat(coinVal) * (parseInt(count) || 0);
                                  });
                                  Object.entries(billCounts).forEach(([billVal, count]) => {
                                    billsSum += parseFloat(billVal) * (parseInt(count) || 0);
                                  });
                                  const totalSum = coinsSum + billsSum;
                                  return (
                                    <div style={{ 
                                      marginTop: '1.5rem', 
                                      padding: '1rem', 
                                      backgroundColor: 'rgba(0,0,0,0.02)', 
                                      borderRadius: '0.375rem', 
                                      border: '1px dashed var(--admin-border)',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '0.5rem'
                                    }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                        <span>Total Monedas:</span>
                                        <strong style={{ color: 'var(--admin-text)' }}>${coinsSum.toFixed(2)}</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                        <span>Total Billetes:</span>
                                        <strong style={{ color: 'var(--admin-text)' }}>${billsSum.toFixed(2)}</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', borderTop: '1px solid var(--admin-border)', paddingTop: '0.5rem', color: 'var(--admin-primary)' }}>
                                        <span>Total Efectivo Contado:</span>
                                        <strong style={{ color: 'var(--admin-primary)' }}>${totalSum.toFixed(2)}</strong>
                                      </div>
                                    </div>
                                  );
                                })()}

                                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                                  <button className="btn-secondary" onClick={() => setCierreStep(1)}>Atrás</button>
                                  <button className="btn-primary" onClick={() => setCierreStep(3)}>Siguiente: Resultado</button>
                                </div>
                              </div>
                            )}

                            {cierreStep === 3 && (
                              <div>
                                <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>Paso 3: Validar Resultados</p>
                                
                                {(() => {
                                  const rep = calculateCierreReport();
                                  if (!rep) return null;
                                  return (
                                    <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                      <div><strong>Efectivo Esperado:</strong> ${rep.efectivoEsperado.toFixed(2)}</div>
                                      <div><strong>Efectivo Contado:</strong> ${rep.efectivoContado.toFixed(2)}</div>
                                      
                                      <div style={{ 
                                        padding: '0.75rem', 
                                        borderRadius: '0.25rem', 
                                        fontWeight: 600,
                                        backgroundColor: rep.diferencia === 0 ? '#ECFDF5' : '#FEF2F2',
                                        color: rep.diferencia === 0 ? '#047857' : '#B91C1C'
                                      }}>
                                        Diferencia: ${rep.diferencia.toFixed(2)} {rep.diferencia === 0 ? '(Caja Correcta)' : rep.diferencia > 0 ? '(Sobrante)' : '(Faltante)'}
                                      </div>
                                    </div>
                                  );
                                })()}

                                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                                  <button className="btn-secondary" onClick={() => setCierreStep(2)}>Atrás</button>
                                  <button className="btn-primary" onClick={handleCierreSubmit}>Realizar Cierre de Caja</button>
                                </div>
                              </div>
                            )}

                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Shift Sales stats */}
                {activeOptionTab === 'ventas_turno' && (
                  <div>
                    <h4>Ventas Realizadas en el Turno</h4>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Buscar por factura, fecha o método de pago..."
                      value={ventasSearchTerm}
                      onChange={(e) => setVentasSearchTerm(e.target.value)}
                      style={{ marginTop: '0.75rem', marginBottom: '0.75rem' }}
                    />
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Factura</th>
                          <th>Fecha</th>
                          <th>Método de Pago</th>
                          <th>Total</th>
                          <th>Estado</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const term = ventasSearchTerm.toLowerCase();
                          const filtered = shiftSales.filter(sale => {
                            if (!term) return true;
                            const facNum = (sale.factura_numero || sale.id || '').toLowerCase();
                            const fecha = (sale.fecha || '').toLowerCase();
                            const metodos = Array.isArray(sale.metodo_pago_detalles) 
                              ? sale.metodo_pago_detalles.map(m => m.metodo).join(' ').toLowerCase()
                              : '';
                            return facNum.includes(term) || fecha.includes(term) || metodos.includes(term);
                          });
                          if (filtered.length === 0) {
                            return <tr><td colSpan="6" style={{ textAlign: 'center' }}>No hay ventas que coincidan.</td></tr>;
                          }
                          return filtered.map(sale => (
                            <tr key={sale.id}>
                              <td>#{sale.factura_numero || sale.id.substring(0,8)}</td>
                              <td>{sale.fecha}</td>
                              <td>
                                {Array.isArray(sale.metodo_pago_detalles) 
                                  ? sale.metodo_pago_detalles.map(m => `${m.metodo.toUpperCase()} ($${parseFloat(m.monto).toFixed(2)})`).join(', ')
                                  : 'N/A'}
                              </td>
                              <td style={{ fontWeight: 700 }}>${sale.total.toFixed(2)}</td>
                              <td>
                                <span className={`status-badge ${sale.estado === 'ACTIVA' ? 'status-activo' : 'status-inactivo'}`}>
                                  {sale.estado}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.35rem' }}>
                                  <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem' }} onClick={() => handlePrintSalePrompt(sale)}>Reimprimir</button>
                                  {sale.estado === 'ACTIVA' && (
                                    <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem', backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' }} onClick={() => handleAnularFactura(sale.id)}>Devolución</button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 3. Register Gasto */}
                {activeOptionTab === 'gastos' && (
                  <div>
                    <form onSubmit={handleAddGasto}>
                      <h4>Registrar Gasto de Caja</h4>
                      <div className="form-group" style={{ marginTop: '1rem' }}>
                        <label className="form-label">Monto ($)</label>
                        <input 
                          type="text" 
                          inputMode="decimal"
                          className="form-input" 
                          placeholder="0.00"
                          value={gastoMonto}
                          onChange={(e) => setGastoMonto(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group" style={{ marginTop: '0.75rem' }}>
                        <label className="form-label">Descripción / Motivo</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="ej: Pago de Hielo"
                          value={gastoMotivo}
                          onChange={(e) => setGastoMotivo(e.target.value)}
                          required
                        />
                      </div>
                      <button type="submit" className="btn-primary" style={{ marginTop: '1rem' }} disabled={isSubmittingGasto}>
                        {isSubmittingGasto ? 'Registrando...' : 'Registrar Gasto'}
                      </button>
                    </form>

                    <h5 style={{ marginTop: '2rem' }}>Lista de Gastos del Turno</h5>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Monto</th>
                          <th>Descripción</th>
                          <th>Fecha</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shiftExpenses.length === 0 ? (
                          <tr><td colSpan="3" style={{ textAlign: 'center' }}>No hay gastos registrados en este turno.</td></tr>
                        ) : (
                          shiftExpenses.map((exp, idx) => (
                            <tr key={idx}>
                              <td>${exp.monto.toFixed(2)}</td>
                              <td>{exp.motivo}</td>
                              <td>{exp.fecha}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeOptionTab === 'creditos' && (
                  <div>
                    <h4>Gestión de Clientes con Crédito</h4>
                    <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', marginBottom: '0.75rem', alignItems: 'center' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Buscar cliente por nombre..."
                        value={creditSearchTerm}
                        onChange={(e) => setCreditSearchTerm(e.target.value)}
                        style={{ margin: 0, flex: 1 }}
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={handleExportCredits}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', height: '38px', padding: '0 1rem' }}
                      >
                        <Download size={16} />
                        Exportar Créditos
                      </button>
                    </div>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Cliente</th>
                          <th>Facturas Pendientes</th>
                          <th>Monto Total</th>
                          <th>Saldo Pendiente</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const aggregated = getAggregatedCredits();
                          const term = creditSearchTerm.toLowerCase();
                          const filtered = aggregated.filter(c => {
                            if (!term) return true;
                            return (c.cliente?.nombre || '').toLowerCase().includes(term);
                          });
                          if (filtered.length === 0) {
                            return <tr><td colSpan="5" style={{ textAlign: 'center' }}>No hay clientes con saldo pendiente de crédito.</td></tr>;
                          }
                          return filtered.map(c => {
                            const totalOriginal = c.invoices.reduce((s, inv) => s + (inv.monto_total || 0), 0);
                            return (
                              <tr key={c.cliente_id}>
                                <td>{c.cliente?.nombre || 'Desconocido'}</td>
                                <td>{c.invoicesCount} factura(s)</td>
                                <td style={{ fontWeight: 600 }}>${totalOriginal.toFixed(2)}</td>
                                <td style={{ fontWeight: 700, color: 'var(--admin-danger)' }}>${c.totalPendiente.toFixed(2)}</td>
                                <td>
                                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                    <button className="btn-secondary" style={{ padding: '0.25rem 0.5rem', height: 'auto', fontSize: '0.75rem' }} onClick={() => setSelectedCreditClient(c)}>Ver Facturas</button>
                                    <button className="btn-secondary" style={{ padding: '0.25rem 0.5rem', height: 'auto', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }} onClick={() => generateEstadoCuentaPDF(c)}>
                                      <FileText size={12} />
                                      Estado Cuenta PDF
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>

                    {selectedCreditClient && selectedCreditClient.invoices && (
                      <div style={{ marginTop: '2rem', borderTop: '1px solid var(--admin-border)', paddingTop: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h5>Cuentas Pendientes de: {selectedCreditClient.cliente?.nombre}</h5>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }} onClick={() => generateEstadoCuentaPDF(selectedCreditClient)}>
                              <FileText size={12} /> Imprimir Estado de Cuenta
                            </button>
                            <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.75rem' }} onClick={() => setSelectedCreditClient(null)}>Ocultar Detalle</button>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.75rem', marginBottom: '1rem', fontSize: '0.85rem', flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ color: 'var(--admin-text-muted)' }}>Monto Total Original: </span>
                            <strong>${selectedCreditClient.invoices.reduce((s, inv) => s + (inv.monto_total || 0), 0).toFixed(2)}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--admin-text-muted)' }}>Total Abonado: </span>
                            <strong style={{ color: '#047857' }}>${(selectedCreditClient.invoices.reduce((s, inv) => s + (inv.monto_total || 0), 0) - selectedCreditClient.totalPendiente).toFixed(2)}</strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--admin-text-muted)' }}>Saldo Pendiente: </span>
                            <strong style={{ color: 'var(--admin-danger)' }}>${selectedCreditClient.totalPendiente.toFixed(2)}</strong>
                          </div>
                        </div>
                        
                        <table className="admin-table" style={{ fontSize: '0.85rem' }}>
                          <thead>
                            <tr>
                              <th>Factura</th>
                              <th>Fecha</th>
                              <th>Monto Original</th>
                              <th>Abonado</th>
                              <th>Saldo Pendiente</th>
                              <th>Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedCreditClient.invoices.map(inv => (
                              <tr key={inv.id}>
                                <td>#{inv.venta?.factura_numero || inv.venta_id?.substring(0,8)}</td>
                                <td>{inv.venta?.fecha || inv.creado_en?.split('T')[0]}</td>
                                <td>${(inv.monto_total || 0).toFixed(2)}</td>
                                <td style={{ color: '#047857', fontWeight: 600 }}>${((inv.monto_total || 0) - (inv.saldo_pendiente || 0)).toFixed(2)}</td>
                                <td style={{ fontWeight: 700, color: 'var(--admin-danger)' }}>${(inv.saldo_pendiente || 0).toFixed(2)}</td>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                    <input 
                                      type="text" 
                                      inputMode="decimal"
                                      className="form-input" 
                                      style={{ width: '70px', padding: '0.2rem', height: '30px', fontSize: '0.8rem' }}
                                      placeholder="0.00"
                                      value={invoiceAbonoMap[inv.id] || ''}
                                      onChange={(e) => setInvoiceAbonoMap(prev => ({ ...prev, [inv.id]: e.target.value }))}
                                    />
                                    <select
                                      className="form-input"
                                      style={{ width: '80px', padding: '0.2rem', height: '30px', fontSize: '0.8rem', margin: 0 }}
                                      value={invoiceAbonoMethodMap[inv.id] || 'efectivo'}
                                      onChange={(e) => setInvoiceAbonoMethodMap(prev => ({ ...prev, [inv.id]: e.target.value }))}
                                    >
                                      <option value="efectivo">Efectivo</option>
                                      <option value="yappy">Yappy</option>
                                      <option value="tarjeta">Tarjeta</option>
                                      <option value="transferencia">Transfer</option>
                                    </select>
                                    <button 
                                      className="btn-primary" 
                                      style={{ padding: '0.2rem 0.5rem', height: '30px', fontSize: '0.75rem', lineHeight: 1 }}
                                      onClick={() => handleRegisterAbonoForInvoice(inv, invoiceAbonoMap[inv.id])}
                                    >
                                      Abonar
                                    </button>
                                    <button 
                                      className="btn-secondary" 
                                      style={{ padding: '0.2rem 0.5rem', height: '30px', fontSize: '0.75rem', lineHeight: 1, display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                                      onClick={() => handlePrintCreditInvoice(inv)}
                                    >
                                      <Printer size={11} /> Factura
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. Client creation and management */}
                {activeOptionTab === 'crear_cliente' && (
                  <div>
                    {editingClient ? (
                      <form onSubmit={handleUpdateClient} style={{ marginBottom: '2rem', borderBottom: '2px solid var(--admin-border)', paddingBottom: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h4>Editar Cliente</h4>
                          <button type="button" className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.75rem' }} onClick={() => setEditingClient(null)}>Cancelar Edición</button>
                        </div>
                        <div className="form-group" style={{ marginTop: '1rem' }}>
                          <label className="form-label">Nombre Completo</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Nombre"
                            value={editingClient.nombre || ''}
                            onChange={(e) => setEditingClient(prev => ({ ...prev, nombre: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group" style={{ marginTop: '0.75rem' }}>
                          <label className="form-label">Teléfono</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Teléfono"
                            value={editingClient.telefono || ''}
                            onChange={(e) => setEditingClient(prev => ({ ...prev, telefono: e.target.value }))}
                          />
                        </div>
                        <div className="form-group" style={{ marginTop: '0.75rem' }}>
                          <label className="form-label">Cédula / Identificación</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Cédula"
                            value={editingClient.cedula || ''}
                            onChange={(e) => setEditingClient(prev => ({ ...prev, cedula: e.target.value }))}
                          />
                        </div>
                        <div className="form-group" style={{ marginTop: '0.75rem' }}>
                          <label className="form-label">Dirección</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Dirección"
                            value={editingClient.direccion || ''}
                            onChange={(e) => setEditingClient(prev => ({ ...prev, direccion: e.target.value }))}
                          />
                        </div>
                        <button type="submit" className="btn-primary" style={{ marginTop: '1.25rem' }} disabled={isSubmittingClient}>
                          {isSubmittingClient ? 'Actualizando...' : 'Actualizar Cliente'}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleCreateClient} style={{ marginBottom: '2rem', borderBottom: '2px solid var(--admin-border)', paddingBottom: '2rem' }}>
                        <h4>Crear Nuevo Cliente</h4>
                        <div className="form-group" style={{ marginTop: '1rem' }}>
                          <label className="form-label">Nombre Completo</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Nombre"
                            value={newClient.nombre}
                            onChange={(e) => setNewClient(prev => ({ ...prev, nombre: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-group" style={{ marginTop: '0.75rem' }}>
                          <label className="form-label">Teléfono</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Teléfono"
                            value={newClient.telefono}
                            onChange={(e) => setNewClient(prev => ({ ...prev, telefono: e.target.value }))}
                          />
                        </div>
                        <div className="form-group" style={{ marginTop: '0.75rem' }}>
                          <label className="form-label">Cédula / Identificación</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Cédula"
                            value={newClient.cedula}
                            onChange={(e) => setNewClient(prev => ({ ...prev, cedula: e.target.value }))}
                          />
                        </div>
                        <div className="form-group" style={{ marginTop: '0.75rem' }}>
                          <label className="form-label">Dirección</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Dirección"
                            value={newClient.direccion}
                            onChange={(e) => setNewClient(prev => ({ ...prev, direccion: e.target.value }))}
                          />
                        </div>
                        <button type="submit" className="btn-primary" style={{ marginTop: '1.25rem' }} disabled={isSubmittingClient}>
                          {isSubmittingClient ? 'Guardando...' : 'Guardar Cliente'}
                        </button>
                      </form>
                    )}

                    <h4>Clientes Registrados</h4>
                    <table className="admin-table" style={{ marginTop: '1rem' }}>
                      <thead>
                        <tr>
                          <th>Nombre</th>
                          <th>Cédula</th>
                          <th>Teléfono</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clientes.length === 0 ? (
                          <tr><td colSpan="4" style={{ textAlign: 'center' }}>No hay clientes registrados.</td></tr>
                        ) : (
                          clientes.map(c => (
                            <tr key={c.id}>
                              <td>{c.nombre}</td>
                              <td>{c.cedula || 'N/A'}</td>
                              <td>{c.telefono || 'N/A'}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.35rem' }}>
                                  <button type="button" className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }} onClick={() => setEditingClient(c)}>
                                    <Edit size={12} />
                                    Editar
                                  </button>
                                  <button type="button" className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem', backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', display: 'flex', alignItems: 'center', gap: '0.2rem' }} onClick={() => handleDeleteClient(c.id)}>
                                    <Trash2 size={12} />
                                    Eliminar
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 6. Invoice receipt history */}
                {activeOptionTab === 'facturas' && (
                  <div>
                    <h4>Historial de Facturas</h4>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Buscar por factura, fecha o estado..."
                      value={facturasSearchTerm}
                      onChange={(e) => setFacturasSearchTerm(e.target.value)}
                      style={{ marginTop: '0.75rem', marginBottom: '0.75rem' }}
                    />
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Factura</th>
                          <th>Total</th>
                          <th>Fecha</th>
                          <th>Estado</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const term = facturasSearchTerm.toLowerCase();
                          const filtered = shiftSales.filter(sale => {
                            if (!term) return true;
                            const facNum = (sale.factura_numero || sale.id || '').toLowerCase();
                            const fecha = (sale.fecha || '').toLowerCase();
                            const estado = (sale.estado || '').toLowerCase();
                            return facNum.includes(term) || fecha.includes(term) || estado.includes(term);
                          });
                          if (filtered.length === 0) {
                            return <tr><td colSpan="5" style={{ textAlign: 'center' }}>No hay facturas que coincidan.</td></tr>;
                          }
                          return filtered.map(sale => (
                            <tr key={sale.id}>
                              <td>#{sale.factura_numero || sale.id.substring(0,8)}</td>
                              <td>${sale.total.toFixed(2)}</td>
                              <td>{sale.fecha}</td>
                              <td>
                                <span className={`status-badge ${sale.estado === 'ACTIVA' ? 'status-activo' : 'status-inactivo'}`}>
                                  {sale.estado}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                  <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem' }} onClick={() => handlePrintSalePrompt(sale)}>Reimprimir</button>
                                  {sale.estado === 'ACTIVA' && (
                                    <>
                                      <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem', backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' }} onClick={() => handleEditSale(sale)}>Editar</button>
                                      <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem', backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' }} onClick={() => handleAnularFactura(sale.id)}>Devolución</button>
                                    </>
                                  )}
                                  <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto', fontSize: '0.7rem', backgroundColor: '#f3f4f6', color: '#1f2937', border: '1px solid #e5e7eb' }} onClick={() => handleDeleteInvoice(sale.id)}>Eliminar</button>
                                </div>
                              </td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 7. Ventas en Espera */}
                {activeOptionTab === 'ventas_espera' && (
                  <div>
                    <h4>Ventas en Espera</h4>
                    {ventasEspera.length === 0 ? (
                      <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)', marginTop: '1rem' }}>No hay ventas en espera.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                        {ventasEspera.map((item) => (
                          <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', border: '1px solid var(--admin-border)', borderRadius: '0.35rem' }}>
                            <div>
                              <strong>Ref: {item.referencia}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>Guardada a las: {item.fecha} ({item.cart.length} artículos)</div>
                            </div>
                            <button 
                              className="btn-primary" 
                              style={{ padding: '0.35rem 0.75rem', height: 'auto', fontSize: '0.8rem' }}
                              onClick={() => {
                                handleLoadVentaEspera(item);
                                setIsOptionsOpen(false);
                              }}
                            >
                              Cargar Venta
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {/* 8. Configuration Pantalla Cliente */}
                {activeOptionTab === 'pantalla_cliente' && (
                  <div>
                    <h4>Configuración del Comercio y Pantalla</h4>
                    <form onSubmit={async (e) => {
                      e.preventDefault();
                      const client = getClient();
                      if (!client) return;
                      try {
                        const { error } = await client
                          .from('configuraciones_empresa')
                          .upsert({
                            empresa_id: getEmpresaId(),
                            cliente_display_activo: displayConfig.activo,
                            cliente_display_mostrar_promos: displayConfig.mostrar_promos,
                            cliente_display_tiempo_agradecimiento: parseInt(displayConfig.tiempo_agradecimiento) || 10,
                            cliente_display_tiempo_rotacion_promos: parseInt(displayConfig.tiempo_rotacion_promos) || 10,
                            logo_url: displayConfig.logo_url,
                            yappy_qr_url: displayConfig.yappy_qr_url,
                            nombre_comercial: displayConfig.nombre_comercial,
                            ruc: displayConfig.ruc,
                            direccion: displayConfig.direccion,
                            telefono: displayConfig.telefono
                          }, { onConflict: 'empresa_id' });
                        if (error) throw error;
                        alert('Configuración guardada correctamente.');
                      } catch (err) {
                        console.error(err);
                        alert('Error guardando configuración.');
                      }
                    }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem', borderBottom: '1px solid var(--admin-border)', paddingBottom: '2rem' }}>
                      
                      <div className="form-group">
                        <label className="form-label">Nombre Comercial del Comercio</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="ej: ROBERT SHOP" 
                          value={displayConfig.nombre_comercial || ''} 
                          onChange={(e) => setDisplayConfig(prev => ({ ...prev, nombre_comercial: e.target.value }))} 
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">RUC / Registro de Identificación</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="ej: 6-716-2045 D.V.7" 
                          value={displayConfig.ruc || ''} 
                          onChange={(e) => setDisplayConfig(prev => ({ ...prev, ruc: e.target.value }))} 
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Dirección Física del Local</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="ej: La Arena, Chitré, Herrera" 
                          value={displayConfig.direccion || ''} 
                          onChange={(e) => setDisplayConfig(prev => ({ ...prev, direccion: e.target.value }))} 
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Teléfono de Contacto</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="ej: 6279-2239" 
                          value={displayConfig.telefono || ''} 
                          onChange={(e) => setDisplayConfig(prev => ({ ...prev, telefono: e.target.value }))} 
                        />
                      </div>

                      <div style={{ borderTop: '1px solid var(--admin-border)', margin: '0.5rem 0' }} />

                      <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input 
                          type="checkbox" 
                          id="display-activo" 
                          checked={displayConfig.activo} 
                          onChange={(e) => setDisplayConfig(prev => ({ ...prev, activo: e.target.checked }))} 
                        />
                        <label htmlFor="display-activo" style={{ fontWeight: 600 }}>Activar Pantalla Cliente</label>
                      </div>

                      <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input 
                          type="checkbox" 
                          id="display-promos" 
                          checked={displayConfig.mostrar_promos} 
                          onChange={(e) => setDisplayConfig(prev => ({ ...prev, mostrar_promos: e.target.checked }))} 
                        />
                        <label htmlFor="display-promos" style={{ fontWeight: 600 }}>Mostrar Promociones en inactividad</label>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Tiempo de Agradecimiento (segundos)</label>
                        <input 
                          type="number" 
                          className="form-input" 
                          value={displayConfig.tiempo_agradecimiento || ''} 
                          onChange={(e) => setDisplayConfig(prev => ({ ...prev, tiempo_agradecimiento: e.target.value }))} 
                          required 
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Rotación de Promociones (segundos)</label>
                        <input 
                          type="number" 
                          className="form-input" 
                          value={displayConfig.tiempo_rotacion_promos || ''} 
                          onChange={(e) => setDisplayConfig(prev => ({ ...prev, tiempo_rotacion_promos: e.target.value }))} 
                          required 
                        />
                      </div>

                      {/* Business Logo Upload */}
                      <div className="form-group">
                        <label className="form-label">Logo del Negocio</label>
                        {displayConfig.logo_url && (
                          <div style={{ marginBottom: '0.5rem' }}>
                            <img src={displayConfig.logo_url} alt="Logo preview" style={{ height: '60px', objectFit: 'contain', borderRadius: '0.25rem' }} />
                          </div>
                        )}
                        <input 
                          type="file" 
                          accept="image/*"
                          className="form-input"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleFileUpload(e.target.files[0], 'logo');
                            }
                          }}
                        />
                      </div>

                      {/* Yappy QR Code Upload */}
                      <div className="form-group">
                        <label className="form-label">Código QR de Yappy</label>
                        {displayConfig.yappy_qr_url && (
                          <div style={{ marginBottom: '0.5rem' }}>
                            <img src={displayConfig.yappy_qr_url} alt="Yappy preview" style={{ height: '100px', objectFit: 'contain', borderRadius: '0.25rem' }} />
                          </div>
                        )}
                        <input 
                          type="file" 
                          accept="image/*"
                          className="form-input"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleFileUpload(e.target.files[0], 'yappy_qr');
                            }
                          }}
                        />
                      </div>

                      <button type="submit" className="btn-primary" style={{ width: 'fit-content' }}>Guardar Configuración</button>
                    </form>

                    <h4 style={{ marginTop: '2rem' }}>Crear Promoción para Pantalla</h4>
                    <form onSubmit={handleCreatePromoDisplay} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem', borderBottom: '1px solid var(--admin-border)', paddingBottom: '2rem' }}>
                      <div className="form-group">
                        <label className="form-label">Título de la Promoción</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="ej: ¡2x1 en Cervezas Nacionales!" 
                          value={newPromo.titulo} 
                          onChange={(e) => setNewPromo(prev => ({ ...prev, titulo: e.target.value }))} 
                          required 
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Etiqueta de la Promoción (Ej: OFERTA EXCLUSIVA, DESCUENTO, NUEVO)</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="OFERTA EXCLUSIVA" 
                          value={newPromo.etiqueta} 
                          onChange={(e) => setNewPromo(prev => ({ ...prev, etiqueta: e.target.value }))} 
                          required 
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Descripción</label>
                        <textarea 
                          className="form-input" 
                          style={{ height: '80px', resize: 'vertical' }}
                          placeholder="Detalles de la promoción..." 
                          value={newPromo.descripcion} 
                          onChange={(e) => setNewPromo(prev => ({ ...prev, descripcion: e.target.value }))} 
                          required 
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Imagen de la Promoción</label>
                        {newPromo.imagen_url && (
                          <div style={{ marginBottom: '0.5rem' }}>
                            <img src={newPromo.imagen_url} alt="Promo preview" style={{ height: '80px', objectFit: 'contain', borderRadius: '0.25rem' }} />
                          </div>
                        )}
                        <input 
                          type="file" 
                          accept="image/*"
                          className="form-input"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleFileUpload(e.target.files[0], 'promo');
                            }
                          }}
                          required={!newPromo.imagen_url}
                        />
                      </div>
                      <button type="submit" className="btn-primary" style={{ width: 'fit-content' }}>Crear Promoción</button>
                    </form>

                    <h4 style={{ marginTop: '2rem' }}>Promociones Activas en Pantalla</h4>
                    <table className="admin-table" style={{ marginTop: '1rem' }}>
                      <thead>
                        <tr>
                          <th>Imagen</th>
                          <th>Etiqueta</th>
                          <th>Título</th>
                          <th>Descripción</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {promocionesDisplay.length === 0 ? (
                          <tr><td colSpan="5" style={{ textAlign: 'center' }}>No hay promociones registradas.</td></tr>
                        ) : (
                          promocionesDisplay.map(promo => (
                            <tr key={promo.id}>
                              <td>
                                {promo.imagen_url ? (
                                  <img src={promo.imagen_url} alt={promo.titulo} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '0.25rem' }} />
                                ) : (
                                  <div style={{ width: '50px', height: '50px', backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: '0.25rem' }} />
                                )}
                              </td>
                              <td>
                                <span className="status-badge" style={{ backgroundColor: '#fce7f3', color: '#db2777', border: 'none', fontWeight: 700 }}>
                                  {promo.etiqueta || 'OFERTA EXCLUSIVA'}
                                </span>
                              </td>
                              <td style={{ fontWeight: 600 }}>{promo.titulo}</td>
                              <td style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>{promo.descripcion}</td>
                              <td>
                                <button className="btn-secondary" style={{ padding: '0.25rem 0.5rem', height: 'auto', fontSize: '0.75rem', color: 'var(--admin-danger)' }} onClick={() => handleDeletePromoDisplay(promo.id)}>Eliminar</button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 9. Control de Envases Tab */}
                {activeOptionTab === 'envases' && (
                  <div>
                    <h4>Control y Devolución de Envases Retornables</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)', marginBottom: '1.5rem' }}>
                      Gestiona los préstamos de envases, registra devoluciones y visualiza el historial de movimientos.
                    </p>

                    {/* Stats Dashboard Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
                      <div style={{ padding: '1rem', backgroundColor: '#eff6ff', borderRadius: '0.5rem', border: '1px solid #bfdbfe', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#1e40af', fontWeight: 'bold' }}>Total Prestados</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1d4ed8', marginTop: '0.25rem' }}>{globalEnvaseStats.prestados}</div>
                      </div>
                      <div style={{ padding: '1rem', backgroundColor: '#f0fdf4', borderRadius: '0.5rem', border: '1px solid #bbf7d0', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#166534', fontWeight: 'bold' }}>Total Devueltos</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#15803d', marginTop: '0.25rem' }}>{globalEnvaseStats.devueltos}</div>
                      </div>
                      <div style={{ padding: '1rem', backgroundColor: '#faf5ff', borderRadius: '0.5rem', border: '1px solid #e9d5ff', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#6b21a8', fontWeight: 'bold' }}>Total Vendidos</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#7e22ce', marginTop: '0.25rem' }}>{globalEnvaseStats.vendidos}</div>
                      </div>
                      <div style={{ padding: '1rem', backgroundColor: '#fff5f5', borderRadius: '0.5rem', border: '1px solid #fecaca', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#991b1b', fontWeight: 'bold' }}>Saldo Pendiente</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#dc2626', marginTop: '0.25rem' }}>{globalEnvaseStats.pendientes}</div>
                      </div>
                    </div>

                    {/* Client Selector */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                      <label style={{ fontWeight: 'bold', fontSize: '0.85rem', color: '#374151' }}>Seleccionar Cliente para ver Préstamos:</label>
                      <select
                        className="form-select"
                        value={selectedEnvasesClient}
                        onChange={(e) => {
                          setSelectedEnvasesClient(e.target.value);
                          setReturningLoan(null);
                        }}
                        style={{ padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db', width: '100%' }}
                      >
                        <option value="">-- Seleccione un Cliente --</option>
                        {clientes.map(c => (
                          <option key={c.id} value={c.id}>{c.nombre} ({c.cedula || 'Sin ID'})</option>
                        ))}
                      </select>
                    </div>

                    {/* Loans List & Return Form */}
                    {selectedEnvasesClient ? (
                      <div>
                        <h5 style={{ fontWeight: 'bold', marginBottom: '0.75rem', color: '#1f2937' }}>Historial de Préstamos del Cliente</h5>
                        
                        {clientLoans.length === 0 ? (
                          <p style={{ fontSize: '0.9rem', color: 'var(--admin-text-muted)', fontStyle: 'italic' }}>Este cliente no tiene registros de préstamos de envases.</p>
                        ) : (
                          <div style={{ overflowX: 'auto' }}>
                            <table className="admin-table" style={{ width: '100%', fontSize: '0.85rem' }}>
                              <thead>
                                <tr>
                                  <th>Producto</th>
                                  <th>Fecha Préstamo</th>
                                  <th style={{ textAlign: 'center' }}>Prestados</th>
                                  <th style={{ textAlign: 'center' }}>Devueltos</th>
                                  <th style={{ textAlign: 'center' }}>Pendientes</th>
                                  <th style={{ textAlign: 'center' }}>Estado</th>
                                  <th style={{ textAlign: 'center' }}>Acciones</th>
                                </tr>
                              </thead>
                              <tbody>
                                {clientLoans.map(loan => {
                                  const pendientes = parseFloat(loan.cantidad_envases) - parseFloat(loan.cantidad_devuelta || 0);
                                  return (
                                    <tr key={loan.id}>
                                      <td style={{ fontWeight: 600 }}>{loan.producto?.nombre || 'Producto Desconocido'}</td>
                                      <td>{loan.fecha_prestamo}</td>
                                      <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{loan.cantidad_envases}</td>
                                      <td style={{ textAlign: 'center', color: '#166534' }}>{loan.cantidad_devuelta || 0}</td>
                                      <td style={{ textAlign: 'center', color: pendientes > 0 ? '#dc2626' : '#166534', fontWeight: 'bold' }}>{pendientes}</td>
                                      <td style={{ textAlign: 'center' }}>
                                        <span className="status-badge" style={{
                                          backgroundColor: loan.estado === 'devuelto' ? '#dcfce7' : '#fef3c7',
                                          color: loan.estado === 'devuelto' ? '#15803d' : '#d97706',
                                          border: 'none',
                                          fontSize: '0.75rem'
                                        }}>
                                          {loan.estado === 'devuelto' ? 'Devuelto' : (loan.estado === 'parcialmente_devuelto' ? 'Parcial' : 'Pendiente')}
                                        </span>
                                      </td>
                                      <td style={{ textAlign: 'center' }}>
                                        {pendientes > 0 ? (
                                          <button
                                            type="button"
                                            className="btn-primary"
                                            style={{ padding: '0.25rem 0.5rem', height: 'auto', fontSize: '0.75rem' }}
                                            onClick={() => {
                                              setReturningLoan(loan);
                                              setDevolucionQty(String(pendientes));
                                            }}
                                          >
                                            Devolver
                                          </button>
                                        ) : (
                                          <span style={{ color: '#9ca3af', fontSize: '0.75rem' }}>Completado</span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {/* Return Container Box */}
                        {returningLoan && (
                          <form onSubmit={handleRegisterDevolucion} style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '0.5rem', border: '1px solid #d1d5db', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#1f2937' }}>
                              Registrar Devolución para: <span style={{ color: 'var(--admin-primary)' }}>{returningLoan.producto?.nombre}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
                              <div style={{ flex: 1 }}>
                                <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem', color: '#4b5563' }}>Cantidad a Devolver:</label>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  className="form-input"
                                  value={devolucionQty}
                                  onChange={(e) => setDevolucionQty(e.target.value)}
                                  placeholder="0.00"
                                  required
                                  style={{ padding: '0.4rem' }}
                                />
                              </div>
                              <button type="submit" className="btn-primary" style={{ padding: '0.4rem 1rem', height: '36px' }}>Guardar</button>
                              <button type="button" className="btn-secondary" style={{ padding: '0.4rem 1rem', height: '36px' }} onClick={() => setReturningLoan(null)}>Cancelar</button>
                            </div>
                          </form>
                        )}
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.9rem', color: 'var(--admin-text-muted)', fontStyle: 'italic', textAlign: 'center', marginTop: '2rem' }}>
                        Seleccione un cliente arriba para ver su estado de cuenta y registrar devoluciones de envases.
                      </p>
                    )}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ========== PRINT TICKET MODAL ========== */}
      {isPrintModalOpen && printTarget && (
        <div className="modal-overlay" onClick={() => setIsPrintModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px', maxHeight: '90vh', overflow: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Vista Previa del Ticket</h3>
              <button className="btn-secondary" style={{ padding: '0.2rem 0.5rem', height: 'auto' }} onClick={() => setIsPrintModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            {/* Format selector */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <button
                className={printFormat === '80mm' ? 'btn-primary' : 'btn-secondary'}
                style={{ padding: '0.35rem 0.75rem', height: 'auto', fontSize: '0.8rem' }}
                onClick={() => setPrintFormat('80mm')}
              >
                <Printer size={14} style={{ marginRight: '0.3rem' }} /> Impresora 80mm
              </button>
              <button
                className={printFormat === 'pdf' ? 'btn-primary' : 'btn-secondary'}
                style={{ padding: '0.35rem 0.75rem', height: 'auto', fontSize: '0.8rem' }}
                onClick={() => setPrintFormat('pdf')}
              >
                <Download size={14} style={{ marginRight: '0.3rem' }} /> Descargar PDF
              </button>
            </div>

            {/* Ticket Preview */}
            <div
              id="ticket-preview"
              style={{
                width: printFormat === '80mm' ? '302px' : '100%',
                margin: '0 auto',
                backgroundColor: '#fff',
                padding: '12px',
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: '12px',
                lineHeight: 1.4,
                border: '1px dashed #ccc',
                color: '#000'
              }}
            >
              {/* Logo */}
              {displayConfig.logo_url && (
                <div style={{ textAlign: 'center', marginBottom: '8px', backgroundColor: '#ffffff', padding: '2px', display: 'block', margin: '0 auto 8px auto', width: '120px' }}>
                  <img src={displayConfig.logo_url} alt="Logo" style={{ maxWidth: '120px', maxHeight: '60px', objectFit: 'contain', backgroundColor: '#ffffff', display: 'block', margin: '0 auto' }} />
                </div>
              )}

              {/* Header */}
              <div style={{ textAlign: 'center', marginBottom: '6px' }}>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>
                  {displayConfig.nombre_comercial || displayConfig.nombre_empresa || 'FOCA POS'}
                </div>
                {displayConfig.ruc && (
                  <div style={{ fontSize: '10px' }}>RUC: {displayConfig.ruc}</div>
                )}
                {displayConfig.direccion && (
                  <div style={{ fontSize: '9px' }}>{displayConfig.direccion}</div>
                )}
                {displayConfig.telefono && (
                  <div style={{ fontSize: '9px' }}>Tel: {displayConfig.telefono}</div>
                )}
              </div>

              <div style={{ borderTop: '1px dashed #000', margin: '4px 0' }} />

              {/* Invoice info */}
              <div style={{ fontSize: '11px', marginBottom: '4px' }}>
                <div><strong>Factura:</strong> {printTarget.factura_numero || 'N/A'}</div>
                <div><strong>Fecha:</strong> {printTarget.fecha} {new Date().toLocaleTimeString('es-PA')}</div>
                {printTarget.cliente_id && (() => {
                  const c = printTarget.cliente || (printTarget.creditRecord?.cliente) || clientes.find(cl => cl.id === printTarget.cliente_id);
                  return c ? <div><strong>Cliente:</strong> {c.nombre}</div> : null;
                })()}
              </div>

              <div style={{ borderTop: '1px dashed #000', margin: '4px 0' }} />

              {/* Items header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '11px', marginBottom: '2px' }}>
                <span style={{ flex: 2 }}>Artículo</span>
                <span style={{ flex: 0.5, textAlign: 'center' }}>Cant</span>
                <span style={{ flex: 1, textAlign: 'right' }}>P.Unit</span>
                <span style={{ flex: 1, textAlign: 'right' }}>Subt</span>
              </div>

              <div style={{ borderTop: '1px solid #ddd', margin: '2px 0' }} />

              {/* Items */}
              {(printTarget.detalles || []).map((det, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '2px' }}>
                  <span style={{ flex: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {det.producto?.nombre || det.presentacion || `Producto ${idx+1}`}
                  </span>
                  <span style={{ flex: 0.5, textAlign: 'center' }}>{det.cantidad}</span>
                  <span style={{ flex: 1, textAlign: 'right' }}>${(det.precio_unitario || 0).toFixed(2)}</span>
                  <span style={{ flex: 1, textAlign: 'right' }}>${(det.subtotal || (det.cantidad * det.precio_unitario) || 0).toFixed(2)}</span>
                </div>
              ))}

              <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

              {/* Totals */}
              <div style={{ fontSize: '11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>${(printTarget.subtotal || 0).toFixed(2)}</span>
                </div>
                {Number(printTarget.descuento || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'green' }}>
                    <span>Descuento:</span>
                    <span>-${Number(printTarget.descuento).toFixed(2)}</span>
                  </div>
                )}
                {(printTarget.impuesto || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>ITBMS:</span>
                    <span>${(printTarget.impuesto).toFixed(2)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '14px', marginTop: '4px' }}>
                  <span>TOTAL:</span>
                  <span>${(printTarget.total || 0).toFixed(2)}</span>
                </div>
              </div>

              <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

              {/* Payment methods */}
              <div style={{ fontSize: '11px' }}>
                <div style={{ fontWeight: 700, marginBottom: '2px' }}>Forma de Pago:</div>
                {Array.isArray(printTarget.metodo_pago_detalles) ? (
                  printTarget.metodo_pago_detalles.map((p, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{(p.metodo || '').toUpperCase()}</span>
                      <span>${parseFloat(p.monto || 0).toFixed(2)}</span>
                    </div>
                  ))
                ) : (
                  <div>Efectivo</div>
                )}

                {/* Change calculation for cash */}
                {Array.isArray(printTarget.metodo_pago_detalles) && (() => {
                  const cashPay = printTarget.metodo_pago_detalles.find(p => p.metodo?.toLowerCase() === 'efectivo');
                  if (cashPay) {
                    const receivedVal = cashPay.recibido !== undefined ? parseFloat(cashPay.recibido) : parseFloat(cashPay.monto || 0);
                    const changeVal = cashPay.cambio !== undefined ? parseFloat(cashPay.cambio) : Math.max(0, receivedVal - (printTarget.total || 0));
                    if (cashPay.recibido !== undefined || receivedVal > (printTarget.total || 0)) {
                      return (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                            <span>Recibido:</span>
                            <span>${receivedVal.toFixed(2)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginTop: '4px', borderTop: '1px dashed #000', paddingTop: '4px' }}>
                            <span>CAMBIO:</span>
                            <span>${changeVal.toFixed(2)}</span>
                          </div>
                        </>
                      );
                    }
                  }
                  return null;
                })()}
              </div>

              <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

              {/* Footer */}
              <div style={{ textAlign: 'center', fontSize: '10px', color: '#555' }}>
                <div>¡Gracias por su compra!</div>
                <div style={{ marginTop: '2px' }}>Conserve su ticket como comprobante</div>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', justifyContent: 'center' }}>
              <button
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                onClick={() => {
                  const ticketEl = document.getElementById('ticket-preview');
                  if (!ticketEl) return;

                  if (printFormat === '80mm') {
                    // Thermal printer: open print dialog with ticket content
                    const printWindow = window.open('', '_blank', 'width=320,height=600');
                    const htmlContent = generateThermalTicketHtml(printTarget, displayConfig, clientes);
                    printWindow.document.write(htmlContent);
                    printWindow.document.close();
                    printWindow.document.title = "";
                    printWindow.focus();
                  } else {
                    // PDF: open in new window for Save as PDF
                    const printWindow = window.open('', '_blank', 'width=800,height=900');
                    const htmlContent = generatePdfInvoiceHtml(printTarget, displayConfig, clientes);
                    printWindow.document.write(htmlContent);
                    printWindow.document.close();
                    printWindow.document.title = "";
                    printWindow.focus();
                  }
                }}
              >
                <Printer size={16} />
                {printFormat === '80mm' ? 'Imprimir Ticket' : 'Guardar como PDF'}
              </button>
              <button className="btn-secondary" onClick={() => setIsPrintModalOpen(false)}>
                Cerrar
              </button>
            </div>
            {printFormat === '80mm' && (
              <div style={{ fontSize: '10px', marginTop: '10px', color: 'var(--admin-text-muted)', textAlign: 'center', lineHeight: 1.3, maxWidth: '280px', margin: '10px auto 0 auto' }}>
                Nota: El corte automático se ejecuta a través del controlador (driver) de su impresora térmica. Si su hardware no dispone de cortador mecánico, realice el corte manual tras la impresión.
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

// Helper functions for PDF Invoice Generation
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

const isValidUrl = (str) => {
  if (!str) return false;
  const s = String(str).trim();
  return s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:image/');
};

const generateThermalTicketHtml = (printTarget, displayConfig, clientes) => {
  const commerceName = displayConfig.nombre_comercial || displayConfig.nombre_empresa || 'FOCA POS';
  const logoUrl = displayConfig.logo_url || '';
  
  const items = printTarget.detalles || [];
  const itemRows = items.map((det, idx) => {
    const qty = det.cantidad || 0;
    const desc = det.producto?.nombre || det.presentacion || `Producto ${idx+1}`;
    const price = parseFloat(det.precio_unitario) || 0;
    const subt = parseFloat(det.subtotal) || (qty * price);
    return `
      <tr style="font-size: 13px; font-family: Arial, sans-serif;">
        <td style="padding: 3px 0; text-align: left; vertical-align: top; word-break: break-all;">${desc}</td>
        <td style="padding: 3px 0; text-align: center; vertical-align: top;">${qty}</td>
        <td style="padding: 3px 0; text-align: right; vertical-align: top;">$${price.toFixed(2)}</td>
        <td style="padding: 3px 0; text-align: right; vertical-align: top; font-weight: bold;">$${subt.toFixed(2)}</td>
      </tr>
    `;
  }).join('');

  // Payment details formatting
  let paymentsHtml = '';
  let receivedHtml = '';
  let changeHtml = '';

  if (Array.isArray(printTarget.metodo_pago_detalles)) {
    const activePayments = printTarget.metodo_pago_detalles.filter(p => parseFloat(p.monto || 0) > 0);
    const methodNames = activePayments.map(p => (p.metodo || 'efectivo').toUpperCase()).join(' / ');
    paymentsHtml = `
      <div style="display: flex; justify-content: space-between; font-size: 12px;">
        <span>Forma de Pago:</span>
        <span style="font-weight: bold;">${methodNames || 'EFECTIVO'}</span>
      </div>
    `;

    const cashPayment = printTarget.metodo_pago_detalles.find(p => p.metodo?.toLowerCase() === 'efectivo');
    if (cashPayment) {
      const receivedVal = cashPayment.recibido !== undefined ? parseFloat(cashPayment.recibido) : parseFloat(cashPayment.monto || 0);
      const changeVal = cashPayment.cambio !== undefined ? parseFloat(cashPayment.cambio) : Math.max(0, receivedVal - (printTarget.total || 0));
      if (cashPayment.recibido !== undefined || receivedVal > (printTarget.total || 0)) {
        receivedHtml = `
          <div style="display: flex; justify-content: space-between; font-size: 12px; margin-top: 3px;">
            <span>Recibido:</span>
            <span>$${receivedVal.toFixed(2)}</span>
          </div>
        `;
        changeHtml = `
          <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 13px; margin-top: 4px; border-top: 1px dashed #000; padding-top: 4px;">
            <span>Cambio:</span>
            <span>$${changeVal.toFixed(2)}</span>
          </div>
        `;
      }
    }
  } else {
    paymentsHtml = `
      <div style="display: flex; justify-content: space-between; font-size: 12px;">
        <span>Forma de Pago:</span>
        <span style="font-weight: bold;">EFECTIVO</span>
      </div>
    `;
  }

  const clientObj = printTarget.cliente || (printTarget.creditRecord?.cliente) || (clientes && clientes.find(cl => cl.id === printTarget.cliente_id));
  const clientName = clientObj ? clientObj.nombre : 'Consumidor Final';

  return `
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Ticket - ${printTarget.factura_numero || ''}</title>
        <style>
          @media print {
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              width: 76mm !important;
            }
          }
          @page {
            size: 80mm auto;
            margin: 0 !important;
          }
          html, body {
            margin: 0;
            padding: 0;
            width: 76mm;
            background-color: #ffffff;
            font-family: Arial, Helvetica, sans-serif;
            color: #000000;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          body {
            padding: 5px 6px;
            box-sizing: border-box;
          }
          .divider {
            border-top: 1px dashed #000000;
            margin: 6px 0;
          }
          .text-center {
            text-align: center;
          }
          .bold {
            font-weight: bold;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
        </style>
      </head>
      <body>
        <div class="text-center" style="margin-bottom: 6px;">
          ${isValidUrl(logoUrl) ? `
            <div style="background-color: #ffffff !important; display: block; margin: 0 auto 4px auto; padding: 2px; text-align: center; width: 120px;">
              <img src="${logoUrl}" alt="Logo" style="max-width: 120px; max-height: 60px; object-fit: contain; background-color: #ffffff !important; display: block; margin: 0 auto;" />
            </div>
          ` : ''}
          <span style="font-size: 15px; font-weight: bold; text-transform: uppercase;">${commerceName}</span><br/>
          ${displayConfig.direccion ? `<span style="font-size: 10px;">${displayConfig.direccion}</span><br/>` : ''}
          ${displayConfig.telefono ? `<span style="font-size: 10px;">Tel: ${displayConfig.telefono}</span><br/>` : ''}
          ${displayConfig.ruc ? `<span style="font-size: 11px;">RUC: ${displayConfig.ruc}</span>` : ''}
        </div>

        <div class="divider"></div>

        <div style="font-size: 11px; line-height: 1.3;">
          <div><strong>Factura:</strong> ${printTarget.factura_numero || 'N/A'}</div>
          <div><strong>Fecha:</strong> ${printTarget.fecha} ${new Date().toLocaleTimeString('es-PA')}</div>
          <div><strong>Cliente:</strong> ${clientName}</div>
        </div>

        <div class="divider"></div>

        <!-- Items Table -->
        <table>
          <thead>
            <tr style="border-bottom: 1px solid #000000; font-size: 11px; font-weight: bold;">
              <th style="text-align: left; padding-bottom: 3px; width: 50%;">Artículo</th>
              <th style="text-align: center; padding-bottom: 3px; width: 12%;">Cant</th>
              <th style="text-align: right; padding-bottom: 3px; width: 18%;">P.Unit</th>
              <th style="text-align: right; padding-bottom: 3px; width: 20%;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows}
          </tbody>
        </table>

        <div class="divider"></div>

        <!-- Totals -->
        <div style="font-size: 12px; line-height: 1.4;">
          <div style="display: flex; justify-content: space-between;">
            <span>Subtotal:</span>
            <span>$${(printTarget.subtotal || 0).toFixed(2)}</span>
          </div>
          ${Number(printTarget.descuento || 0) > 0 ? `
          <div style="display: flex; justify-content: space-between; color: #000;">
            <span>Descuento:</span>
            <span>-$${Number(printTarget.descuento).toFixed(2)}</span>
          </div>
          ` : ''}
          ${Number(printTarget.impuesto || 0) > 0 ? `
            <div style="display: flex; justify-content: space-between;">
              <span>ITBMS:</span>
              <span>$${Number(printTarget.impuesto).toFixed(2)}</span>
            </div>
          ` : ''}
          <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 14px; margin-top: 3px; border-top: 1px solid #000; padding-top: 3px;">
            <span>TOTAL:</span>
            <span>$${(printTarget.total || 0).toFixed(2)}</span>
          </div>
        </div>

        <div class="divider"></div>

        <!-- Payment details -->
        <div style="font-size: 11px; line-height: 1.3;">
          ${paymentsHtml}
          ${receivedHtml}
          ${changeHtml}
        </div>

        <div class="divider" style="margin-top: 8px;"></div>

        <div class="text-center" style="font-size: 11px; margin-top: 6px;">
          <div>¡Gracias por su compra!</div>
          <div style="font-size: 9px; color: #444; margin-top: 2px;">Conserve su ticket</div>
        </div>

        <!-- Paper feed space past cutter line -->
        <div style="height: 50px;"></div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              window.close();
            }, 300);
          };
        </script>
      </body>
    </html>
  `;
};

const generatePdfInvoiceHtml = (printTarget, displayConfig, clientes) => {
  const isCredit = !!printTarget.creditRecord;
  const clientObj = printTarget.cliente || (printTarget.creditRecord?.cliente) || clientes.find(cl => cl.id === printTarget.cliente_id);
  const clientName = clientObj ? clientObj.nombre : 'Consumidor Final';
  const clientPhone = clientObj ? (clientObj.telefono || 'N/A') : 'N/A';
  
  const commerceName = displayConfig.nombre_comercial || displayConfig.nombre_empresa || 'FOCA POS';
  const logoUrl = displayConfig.logo_url || '';
  const initials = commerceName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  const userObj = JSON.parse(localStorage.getItem('user_session')) || {};
  const sellerName = userObj.nombre || 'Vendedor';

  const saleType = isCredit ? 'Crédito' : 'Contado';
  
  // Format payment methods
  let paymentMethodStr = 'Efectivo';
  if (Array.isArray(printTarget.metodo_pago_detalles)) {
    paymentMethodStr = printTarget.metodo_pago_detalles
      .map(p => (p.metodo || 'efectivo').toUpperCase())
      .join(' / ');
  }

  // Abonos and pending balance
  const total = parseFloat(printTarget.total) || 0;
  const abonos = parseFloat(printTarget.abonosTotal) || 0;
  const pendingTotal = isCredit ? (total - abonos) : 0;

  // Items rows
  const itemRows = (printTarget.detalles || []).map((det, idx) => {
    const qty = det.cantidad || 0;
    const desc = det.producto?.nombre || det.presentacion || `Producto ${idx+1}`;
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

  // Pagaré parameters
  const dueDateStr = printTarget.creditRecord?.fecha_vencimiento || '';
  const dueDateSpanish = formatDateSpanish(dueDateStr);
  const invoiceDateSpanish = formatDateSpanish(printTarget.fecha);
  const locationUpper = (displayConfig.direccion || 'LA ARENA').split(',')[0].toUpperCase();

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

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Factura ${printTarget.factura_numero || ''}</title>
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
        .badge-box {
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 6px 12px;
          text-align: center;
          background-color: #f8fafc;
          min-width: 80px;
        }
        .badge-title {
          font-size: 8px;
          text-transform: uppercase;
          color: #64748b;
          font-weight: bold;
          margin-bottom: 2px;
        }
        .badge-value {
          font-size: 11px;
          font-weight: bold;
          color: #0f172a;
        }
        .meta-title {
          font-size: 9px;
          text-transform: uppercase;
          color: #64748b;
          font-weight: bold;
          margin-bottom: 4px;
        }
        .meta-value {
          font-size: 12px;
          font-weight: bold;
          color: #0f172a;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 20px;
        }
        th {
          background-color: #1e293b;
          color: #ffffff;
          font-weight: bold;
          font-size: 10px;
          text-transform: uppercase;
          padding: 8px;
          border: none;
        }
        tr:nth-child(even) {
          background-color: #f8fafc;
        }
      </style>
    </head>
    <body>
      <!-- Top header wrapper -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 25px;">
        
        <!-- Left: Logo & Commerce info -->
        <div style="display: flex; align-items: center; gap: 15px; width: 45%;">
          ${logoUrl ? `
            <div style="background-color: #ffffff !important; display: inline-block; padding: 2px;">
              <img src="${logoUrl}" alt="Logo" style="max-width: 70px; max-height: 70px; object-fit: contain; background-color: #ffffff !important;" />
            </div>
          ` : `
            <div style="width: 50px; height: 50px; background-color: #0f172a; color: white; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 20px;">
              ${initials}
            </div>
          `}
          <div>
            <h1 style="margin: 0; font-size: 16px; font-weight: bold; color: #0f172a; text-transform: uppercase; letter-spacing: -0.5px;">${commerceName}</h1>
            ${displayConfig.ruc ? `<div style="font-size: 10px; color: #475569; margin-top: 2px;"><strong>RUC:</strong> ${displayConfig.ruc}</div>` : ''}
            ${displayConfig.direccion ? `<div style="font-size: 10px; color: #475569;">${displayConfig.direccion}</div>` : ''}
            ${displayConfig.telefono ? `<div style="font-size: 10px; color: #475569;"><strong>Tel:</strong> ${displayConfig.telefono}</div>` : ''}
          </div>
        </div>

        <!-- Center: Document Title & Date Badges -->
        <div style="text-align: center; width: 35%;">
          <h2 style="margin: 0 0 10px 0; font-size: 20px; font-weight: 900; letter-spacing: 2px; color: #0f172a;">FACTURA</h2>
          <div style="display: flex; gap: 6px; justify-content: center;">
            <div class="badge-box">
              <div class="badge-title">Número</div>
              <div class="badge-value" style="color: #000;">${printTarget.factura_numero || 'N/A'}</div>
            </div>
            <div class="badge-box">
              <div class="badge-title">Fecha</div>
              <div class="badge-value">${printTarget.fecha}</div>
            </div>
            <div class="badge-box">
              <div class="badge-title">Vence</div>
              <div class="badge-value">${dueDateStr || printTarget.fecha}</div>
            </div>
          </div>
        </div>

        <!-- Right: Verification QR -->
        <div style="text-align: right; width: 15%;">
          <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=Invoice:${printTarget.factura_numero || ''}" alt="QR Code" style="width: 70px; height: 70px;" />
          <div style="font-size: 8px; color: #64748b; font-weight: bold; margin-top: 2px; text-transform: uppercase; text-align: center; width: 70px; margin-left: auto;">Verificar QR</div>
        </div>
      </div>

      <div style="border-top: 1.5px solid #0f172a; margin-bottom: 20px;"></div>

      <!-- Customer Meta Row -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 25px; background-color: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #f1f5f9;">
        <div>
          <div class="meta-title">Cliente</div>
          <div class="meta-value">${clientName}</div>
        </div>
        <div>
          <div class="meta-title">Teléfono</div>
          <div class="meta-value">${clientPhone}</div>
        </div>
        <div>
          <div class="meta-title">Vendedor</div>
          <div class="meta-value">${sellerName}</div>
        </div>
        <div>
          <div class="meta-title">Tipo de Venta</div>
          <div class="meta-value">${saleType}</div>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px; padding: 0 12px;">
        <div>
          <div class="meta-title">Método de Pago</div>
          <div class="meta-value" style="font-size: 11px;">${paymentMethodStr}</div>
        </div>
      </div>

      <!-- Items Table -->
      <table>
        <thead>
          <tr>
            <th style="width: 8%; text-align: left; padding: 8px;">Cant</th>
            <th style="width: 8%; text-align: center; padding: 8px;">Dev</th>
            <th style="width: 50%; text-align: left; padding: 8px;">Descripción</th>
            <th style="width: 8%; text-align: center; padding: 8px;">Und</th>
            <th style="width: 13%; text-align: right; padding: 8px;">P. Unit</th>
            <th style="width: 13%; text-align: right; padding: 8px;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>

      <!-- Bottom totals & summary -->
      <div style="display: flex; justify-content: flex-end; margin-top: 25px;">
        <div style="width: 350px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; display: flex; flex-direction: column; gap: 8px;">
          <div style="display: flex; justify-content: space-between; font-size: 11px;">
            <span style="color: #475569; font-weight: 600;">SUBTOTAL BRUTO:</span>
            <span style="font-weight: bold;">B/. ${(parseFloat(printTarget.subtotal) || 0).toFixed(2)}</span>
          </div>
          ${(parseFloat(printTarget.descuento) || 0) > 0 ? `
          <div style="display: flex; justify-content: space-between; font-size: 11px; color: #16a34a;">
            <span style="font-weight: 600;">DESCUENTO:</span>
            <span style="font-weight: bold;">-B/. ${(parseFloat(printTarget.descuento) || 0).toFixed(2)}</span>
          </div>
          ` : ''}
          ${(parseFloat(printTarget.impuesto) || 0) > 0 ? `
          <div style="display: flex; justify-content: space-between; font-size: 11px;">
            <span style="color: #475569; font-weight: 600;">ITBMS:</span>
            <span style="font-weight: bold;">B/. ${(parseFloat(printTarget.impuesto) || 0).toFixed(2)}</span>
          </div>
          ` : ''}
          <div style="display: flex; justify-content: space-between; font-size: 11px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
            <span style="color: #475569; font-weight: 600;">MONTO TOTAL:</span>
            <span style="font-weight: bold;">B/. ${total.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 11px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
            <span style="color: #475569; font-weight: 600;">MONTO PAGADO / ABONO:</span>
            <span style="font-weight: bold; color: #475569;">B/. ${abonos.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 6px;">
            <span style="font-size: 12px; font-weight: bold; color: #1e293b;">TOTAL PENDIENTE:</span>
            <span style="font-size: 18px; font-weight: 900; color: #2563eb;">B/. ${(isCredit ? pendingTotal : 0).toFixed(2)}</span>
          </div>
        </div>
      </div>

      <!-- Promissory Note (Pagaré) Section -->
      ${pagareSection}

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
            window.close();
          }, 300);
        };
      </script>
    </body>
    </html>
  `;
};

export default CajaPage;

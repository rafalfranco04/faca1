import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShoppingCart, QrCode, CreditCard, Landmark, CheckCircle, Image as ImageIcon } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

const getClient = () => {
  return getSupabaseClient();
};

const ClienteDisplayPage = () => {
  const [searchParams] = useSearchParams();
  const cajaId = searchParams.get('caja_id');

  // Display state
  const [empresaInfo, setEmpresaInfo] = useState({ nombre: 'FocaPOS', logo_url: '' });
  const [config, setConfig] = useState({
    mostrar_promos: true,
    tiempo_agradecimiento: 10,
    tiempo_rotacion_promos: 10
  });
  const [sessionState, setSessionState] = useState({
    estado: 'PROMOCIONES', // 'ACTIVA', 'AGRADECIMIENTO', 'PROMOCIONES'
    venta_actual: {
      cart: [],
      totals: { subtotal: 0, tax: 0, total: 0, discount: 0 },
      paymentMethods: { efectivo: '', yappy: '', transferencia: '', tarjeta: '', credito: '' },
      selectedClient: ''
    }
  });

  const [promos, setPromos] = useState([]);
  const [currentPromoIndex, setCurrentPromoIndex] = useState(0);
  const [dateTime, setDateTime] = useState(new Date());

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch initial info & promotions
  const loadData = async () => {
    const client = getClient();
    if (!client) return;

    try {
      // 1. Fetch display session if exists
      if (cajaId) {
        const { data: sessData } = await client
          .from('customer_display_sessions')
          .select('*')
          .eq('caja_id', cajaId)
          .maybeSingle();
        if (sessData) {
          setSessionState({
            estado: sessData.estado,
            venta_actual: sessData.venta_actual || { cart: [], totals: { subtotal: 0, tax: 0, total: 0, discount: 0 } }
          });
        }
      }

      // 2. Fetch company configurations
      const { data: configData } = await client
        .from('configuraciones_empresa')
        .select('*, empresa:empresas(nombre)')
        .maybeSingle();

      if (configData) {
        setEmpresaInfo({
          nombre: configData.empresa?.nombre || 'FocaPOS',
          logo_url: configData.logo_url || '',
          yappy_qr_url: configData.yappy_qr_url || '',
          transferencia_banco: configData.transferencia_banco || '',
          transferencia_titular: configData.transferencia_titular || '',
          transferencia_cuenta: configData.transferencia_cuenta || '',
          transferencia_tipo: configData.transferencia_tipo || ''
        });

        setConfig({
          mostrar_promos: configData.cliente_display_mostrar_promos ?? true,
          tiempo_agradecimiento: configData.cliente_display_tiempo_agradecimiento ?? 10,
          tiempo_rotacion_promos: configData.cliente_display_tiempo_rotacion_promos ?? 10
        });
      }

      // 3. Fetch active promotions
      const { data: promoData } = await client
        .from('promociones_display')
        .select('*')
        .eq('estado', 'activo');
      
      // If we don't have direct promotions, fall back to combos or mock items
      if (promoData && promoData.length > 0) {
        setPromos(promoData);
      } else {
        const { data: combosData } = await client.from('combos').select('*');
        if (combosData && combosData.length > 0) {
          setPromos(combosData.map(c => ({
            id: c.id,
            titulo: c.nombre,
            descripcion: '¡Combo especial a un precio increíble!',
            imagen_url: c.imagen_url
          })));
        }
      }
    } catch (err) {
      console.error('Error loading customer display data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, [cajaId]);

  // Supabase Realtime subscription
  useEffect(() => {
    const client = getClient();
    if (!client || !cajaId) return;

    const channel = client
      .channel(`display-${cajaId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'customer_display_sessions',
        filter: `caja_id=eq.${cajaId}`
      }, (payload) => {
        if (payload.new) {
          setSessionState({
            estado: payload.new.estado,
            venta_actual: payload.new.venta_actual || { cart: [], totals: { subtotal: 0, tax: 0, total: 0, discount: 0 } }
          });
        }
      })
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [cajaId]);

  // Auto-rotating promotions timer
  useEffect(() => {
    if (sessionState.estado !== 'PROMOCIONES' || promos.length <= 1) return;
    const intervalTime = config.tiempo_rotacion_promos * 1000;
    const timer = setInterval(() => {
      setCurrentPromoIndex(prev => (prev + 1) % promos.length);
    }, intervalTime);
    return () => clearInterval(timer);
  }, [sessionState.estado, promos, config.tiempo_rotacion_promos]);

  // Calculations for cash payments
  const getCashDetails = () => {
    const venta = sessionState.venta_actual;
    const cashStr = venta.paymentMethods?.efectivo || '0';
    const cashVal = parseFloat(cashStr) || 0;
    const totalVal = venta.totals?.total || 0;
    const changeVal = Math.max(0, cashVal - totalVal);
    return { cashVal, changeVal };
  };

  const { cashVal, changeVal } = getCashDetails();

  return (
    <div className="client-display-root" style={{
      width: '100vw',
      height: '100vh',
      backgroundColor: '#f3f4f6',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: "'Outfit', sans-serif",
      color: '#1f2937',
      overflow: 'hidden'
    }}>
      <style>{`
        @media (max-width: 900px) {
          .client-display-root {
            height: auto !important;
            overflow: auto !important;
          }
          .client-display-header {
            flex-direction: column !important;
            align-items: center !important;
            gap: 1rem !important;
            text-align: center !important;
          }
          .client-display-main-layout {
            grid-template-columns: 1fr !important;
            height: auto !important;
            overflow: visible !important;
          }
          .client-display-main-layout > div {
            height: auto !important;
            max-height: 500px !important;
            overflow: auto !important;
          }
        }
      `}</style>
      {/* Header */}
      <header className="client-display-header" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1.25rem 2rem',
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {empresaInfo.logo_url ? (
            <img src={empresaInfo.logo_url} alt="Logo" style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '0.5rem' }} />
          ) : (
            <div style={{ width: '48px', height: '48px', backgroundColor: '#e91e8c', color: '#ffffff', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '1.25rem' }}>
              F
            </div>
          )}
          <span style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1f2937' }}>{empresaInfo.nombre}</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            {dateTime.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#e91e8c' }}>
            {dateTime.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        
        {/* VIEW 1: ACTIVE CART & CHECKOUT */}
        {sessionState.estado === 'ACTIVA' && (
          <div className="client-display-main-layout" style={{ display: 'grid', gridTemplateColumns: '1fr 450px', gap: '1.5rem', width: '100%', padding: '1.5rem', height: '100%', boxSizing: 'border-box' }}>
            
            {/* Left Column: Cart Items list */}
            <div style={{ display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderRadius: '1rem', border: '1px solid #e5e7eb', padding: '1.5rem', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '2px solid #e91e8c', paddingBottom: '1rem', marginBottom: '1rem' }}>
                <ShoppingCart size={28} style={{ color: '#e91e8c' }} />
                <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>Tu Detalle de Compra</h2>
              </div>

              <div style={{ flex: 1, overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e5e7eb', color: '#6b7280', fontSize: '1.1rem', fontWeight: 600 }}>
                      <th style={{ padding: '0.75rem' }}>Producto</th>
                      <th style={{ padding: '0.75rem', textAlign: 'center', width: '100px' }}>Cant</th>
                      <th style={{ padding: '0.75rem', textAlign: 'right', width: '120px' }}>Precio</th>
                      <th style={{ padding: '0.75rem', textAlign: 'right', width: '150px' }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(sessionState.venta_actual?.cart || []).map((item, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #f3f4f6', fontSize: '1.25rem', fontWeight: 500 }}>
                        <td style={{ padding: '1rem 0.75rem' }}>
                          <div>{item.nombre}</div>
                          <div style={{ fontSize: '0.9rem', color: '#9ca3af' }}>{item.presentacion}</div>
                        </td>
                        <td style={{ padding: '1rem 0.75rem', textAlign: 'center', fontWeight: 700 }}>{item.qty}</td>
                        <td style={{ padding: '1rem 0.75rem', textAlign: 'right' }}>${parseFloat(item.precio).toFixed(2)}</td>
                        <td style={{ padding: '1rem 0.75rem', textAlign: 'right', fontWeight: 700, color: '#e91e8c' }}>${parseFloat(item.subtotal).toFixed(2)}</td>
                      </tr>
                    ))}
                    {(sessionState.venta_actual?.cart || []).length === 0 && (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center', padding: '4rem', color: '#9ca3af', fontSize: '1.2rem' }}>
                          Iniciando nueva compra...
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Column: Checkout Summary & Instructions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Totals Summary */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: '1rem', border: '1px solid #e5e7eb', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.35rem', fontWeight: 700, borderBottom: '1px solid #f3f4f6', paddingBottom: '0.5rem' }}>Resumen</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '1.15rem' }}>
                  <span style={{ color: '#6b7280' }}>Subtotal</span>
                  <strong>${parseFloat(sessionState.venta_actual?.totals?.subtotal || 0).toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '1.15rem' }}>
                  <span style={{ color: '#6b7280' }}>ITBMS (Impuesto)</span>
                  <strong>${parseFloat(sessionState.venta_actual?.totals?.tax || 0).toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #e5e7eb', paddingTop: '1rem', marginTop: '1rem' }}>
                  <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>TOTAL</span>
                  <span style={{ fontSize: '2rem', fontWeight: 900, color: '#e91e8c' }}>
                    ${parseFloat(sessionState.venta_actual?.totals?.total || 0).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Payment Methods Instruction Screens */}
              <div style={{ flex: 1, backgroundColor: '#ffffff', borderRadius: '1rem', border: '1px solid #e5e7eb', padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                
                {/* 1. YAPPY QR */}
                {parseFloat(sessionState.venta_actual?.paymentMethods?.yappy) > 0 && (
                  <div style={{ textAlign: 'center', width: '100%' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: '#0084FF', fontWeight: 800, fontSize: '1.3rem', textTransform: 'uppercase', marginBottom: '1rem', backgroundColor: '#E6F4FF', padding: '0.5rem 1rem', borderRadius: '2rem' }}>
                      <QrCode size={22} />
                      Pago con Yappy
                    </div>
                    <div>
                      {empresaInfo.yappy_qr_url ? (
                        <img 
                          src={empresaInfo.yappy_qr_url} 
                          alt="Yappy QR Code" 
                          style={{ maxWidth: '240px', maxHeight: '240px', borderRadius: '0.5rem', border: '1px solid #e5e7eb', padding: '0.5rem' }} 
                        />
                      ) : (
                        <div style={{ padding: '2rem', color: '#9ca3af', border: '2px dashed #e5e7eb', borderRadius: '1rem' }}>
                          Código QR no configurado.
                        </div>
                      )}
                    </div>
                    <div style={{ marginTop: '0.75rem', fontWeight: 700, color: '#1f2937', fontSize: '1.15rem' }}>
                      Monto a enviar: <span style={{ color: '#e91e8c', fontSize: '1.3rem' }}>${parseFloat(sessionState.venta_actual?.paymentMethods?.yappy).toFixed(2)}</span>
                    </div>
                  </div>
                )}

                {/* 2. TRANSFER BANKING DETAILS */}
                {parseFloat(sessionState.venta_actual?.paymentMethods?.transferencia) > 0 && (
                  <div style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: '#059669', fontWeight: 800, fontSize: '1.25rem', textTransform: 'uppercase', backgroundColor: '#ECFDF5', padding: '0.5rem 1rem', borderRadius: '2rem' }}>
                        <Landmark size={22} />
                        Pago por Transferencia
                      </div>
                    </div>
                    <div style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '0.75rem', padding: '1rem', fontSize: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div><strong>Banco:</strong> {empresaInfo.transferencia_banco || 'N/A'}</div>
                      <div><strong>Beneficiario:</strong> {empresaInfo.transferencia_titular || 'N/A'}</div>
                      <div><strong>Nº de Cuenta:</strong> {empresaInfo.transferencia_cuenta || 'N/A'}</div>
                      <div><strong>Tipo de Cuenta:</strong> {empresaInfo.transferencia_tipo || 'N/A'}</div>
                    </div>
                    <div style={{ marginTop: '1rem', textAlign: 'center', fontWeight: 700, fontSize: '1.15rem' }}>
                      Monto a transferir: <span style={{ color: '#e91e8c', fontSize: '1.3rem' }}>${parseFloat(sessionState.venta_actual?.paymentMethods?.transferencia).toFixed(2)}</span>
                    </div>
                  </div>
                )}

                {/* 3. CASH CHANGE CALCULATOR */}
                {parseFloat(sessionState.venta_actual?.paymentMethods?.efectivo) > 0 && (
                  <div style={{ textAlign: 'center', width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'inline-flex', alignSelf: 'center', alignItems: 'center', gap: '0.5rem', color: '#d97706', fontWeight: 800, fontSize: '1.25rem', textTransform: 'uppercase', backgroundColor: '#FEF3C7', padding: '0.5rem 1rem', borderRadius: '2rem' }}>
                      Pago en Efectivo
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ fontSize: '1.15rem', color: '#6b7280' }}>Monto Recibido:</div>
                      <div style={{ fontSize: '2rem', fontWeight: 800 }}>${cashVal.toFixed(2)}</div>
                    </div>
                    <div style={{ borderTop: '2px dashed #e5e7eb', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ fontSize: '1.25rem', color: '#059669', fontWeight: 700 }}>Cambio a Devolver:</div>
                      <div style={{ fontSize: '3rem', fontWeight: 900, color: '#059669' }}>${changeVal.toFixed(2)}</div>
                    </div>
                  </div>
                )}

                {/* 4. CREDIT SALE */}
                {parseFloat(sessionState.venta_actual?.paymentMethods?.credito) > 0 && (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: '#6d28d9', fontWeight: 800, fontSize: '1.3rem', textTransform: 'uppercase', marginBottom: '1.5rem', backgroundColor: '#F5F3FF', padding: '0.5rem 1rem', borderRadius: '2rem' }}>
                      Venta a Crédito
                    </div>
                    <div style={{ fontSize: '1.2rem', color: '#6b7280' }}>Registrado a favor de:</div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color: '#1f2937', marginTop: '0.5rem' }}>
                      {sessionState.venta_actual?.selectedClient || 'Cliente Registrado'}
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#6d28d9', marginTop: '1rem' }}>
                      Monto en Cuenta: ${parseFloat(sessionState.venta_actual?.paymentMethods?.credito).toFixed(2)}
                    </div>
                  </div>
                )}

                {/* 5. CARD PAYMENT */}
                {parseFloat(sessionState.venta_actual?.paymentMethods?.tarjeta) > 0 && (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: '#4b5563', fontWeight: 800, fontSize: '1.3rem', textTransform: 'uppercase', marginBottom: '1.5rem', backgroundColor: '#f3f4f6', padding: '0.5rem 1rem', borderRadius: '2rem' }}>
                      <CreditCard size={22} />
                      Pago con Tarjeta
                    </div>
                    <div style={{ fontSize: '1.2rem', color: '#6b7280' }}>Por favor, proceda al punto de cobro con tarjeta.</div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#1f2937', marginTop: '1.5rem' }}>
                      ${parseFloat(sessionState.venta_actual?.paymentMethods?.tarjeta).toFixed(2)}
                    </div>
                  </div>
                )}

                {/* DEFAULT NO CHECKOUT IN PROGRESS YET */}
                {!Object.values(sessionState.venta_actual?.paymentMethods || {}).some(v => parseFloat(v) > 0) && (
                  <div style={{ textAlign: 'center', color: '#9ca3af' }}>
                    <ShoppingCart size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                    <div style={{ fontSize: '1.2rem', fontWeight: 600 }}>Esperando selección de pago...</div>
                  </div>
                )}

              </div>

            </div>

          </div>
        )}

        {/* VIEW 2: THANK YOU CHECKOUT PAGE */}
        {sessionState.estado === 'AGRADECIMIENTO' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff', padding: '2rem', textAlign: 'center' }}>
            <CheckCircle size={96} style={{ color: '#059669', marginBottom: '1.5rem' }} />
            <h1 style={{ fontSize: '3.5rem', fontWeight: 900, color: '#1f2937', margin: '0 0 1rem 0' }}>
              ¡GRACIAS POR SU COMPRA!
            </h1>
            <p style={{ fontSize: '1.75rem', color: '#6b7280', margin: '0 0 2rem 0' }}>
              Su pago ha sido procesado de forma correcta.
            </p>
            
            <div style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '1.5rem', padding: '2rem 3rem', display: 'inline-flex', flexDirection: 'column', gap: '0.5rem', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)' }}>
              <div style={{ fontSize: '1.35rem', color: '#9ca3af', fontWeight: 600 }}>TOTAL ABONADO</div>
              <div style={{ fontSize: '3.5rem', fontWeight: 900, color: '#e91e8c' }}>
                ${parseFloat(sessionState.venta_actual?.totals?.total || 0).toFixed(2)}
              </div>
            </div>

            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: '#e91e8c', marginTop: '3rem', fontStyle: 'italic' }}>
              ¡Vuelva pronto!
            </h2>
          </div>
        )}

        {/* VIEW 3: INACTIVE ROTATING SLIDESHOW / PROMOTIONS */}
        {sessionState.estado === 'PROMOCIONES' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', overflow: 'hidden', position: 'relative' }}>
            {promos.length > 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', height: '100%' }}>
                {/* Active promotion slide */}
                <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', position: 'relative', height: '100%' }}>
                  {promos[currentPromoIndex].imagen_url ? (
                    <img 
                      src={promos[currentPromoIndex].imagen_url} 
                      alt={promos[currentPromoIndex].titulo} 
                      style={{ flex: '1 1 350px', height: '100%', minHeight: '300px', objectFit: 'cover' }} 
                    />
                  ) : (
                    <div style={{ flex: '1 1 350px', height: '100%', minHeight: '300px', backgroundColor: '#fce7f3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#db2777' }}>
                      <ImageIcon size={96} />
                    </div>
                  )}
                  
                  <div style={{ flex: '1 1 350px', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '2rem 3rem', boxSizing: 'border-box' }}>
                    <div style={{ display: 'inline-block', backgroundColor: '#fce7f3', color: '#db2777', fontWeight: 800, padding: '0.5rem 1rem', borderRadius: '0.35rem', fontSize: '1.25rem', marginBottom: '1.5rem', textTransform: 'uppercase', letterSpacing: '0.1em', width: 'fit-content' }}>
                      {promos[currentPromoIndex].etiqueta || 'OFERTA EXCLUSIVA'}
                    </div>
                    <h1 style={{ fontSize: '3.5rem', fontWeight: 900, lineHeight: 1.1, color: '#1f2937', marginBottom: '1.5rem' }}>
                      {promos[currentPromoIndex].titulo}
                    </h1>
                    <p style={{ fontSize: '1.75rem', color: '#6b7280', lineHeight: 1.4 }}>
                      {promos[currentPromoIndex].descripcion}
                    </p>
                  </div>
                </div>

                {/* Progress Indicators */}
                <div style={{ position: 'absolute', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '0.5rem', zIndex: 10 }}>
                  {promos.map((_, idx) => (
                    <div 
                      key={idx} 
                      style={{ 
                        width: '12px', 
                        height: '12px', 
                        borderRadius: '50%', 
                        backgroundColor: idx === currentPromoIndex ? '#e91e8c' : '#d1d5db',
                        transition: 'all 0.3s ease'
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', backgroundColor: '#fce7f3', color: '#db2777', textAlign: 'center', padding: '3rem' }}>
                <CheckCircle size={64} style={{ marginBottom: '1rem' }} />
                <h1 style={{ fontSize: '2.5rem', fontWeight: 800, margin: '0 0 1rem 0' }}>BIENVENIDO A {empresaInfo.nombre}</h1>
                <p style={{ fontSize: '1.25rem', color: '#be185d' }}>Por favor, realice su pedido en la caja registradora.</p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default ClienteDisplayPage;

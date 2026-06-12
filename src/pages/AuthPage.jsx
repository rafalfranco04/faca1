import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSupabaseClient } from '../lib/supabase';

const AuthPage = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('2');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const client = getSupabaseClient();

    if (client) {
      try {
        if (isLogin) {
          // LOG IN
          const { data: authData, error: authError } = await client.auth.signInWithPassword({ email, password });
          if (authError) throw authError;

          const { data: userRecord, error: userError } = await client
            .from('usuarios')
            .select('*')
            .eq('id', authData.user.id)
            .single();
          if (userError) throw userError;

          localStorage.setItem('user_session', JSON.stringify({ 
            id: userRecord.id, 
            email: email, 
            rol_id: String(userRecord.rol_id), 
            nombre: userRecord.nombre 
          }));
          localStorage.setItem('empresa_id', userRecord.empresa_id);
          
          if (String(userRecord.rol_id) === '3') {
            navigate('/caja');
          } else {
            navigate('/admin');
          }
        } else {
          // SIGN UP & REGISTER
          const { data: authData, error: authError } = await client.auth.signUp({ email, password });
          if (authError) throw authError;

          const { data: company, error: compError } = await client
            .from('empresas')
            .insert([{ nombre: companyName }])
            .select()
            .single();
          if (compError) throw compError;

          const { error: userError } = await client
            .from('usuarios')
            .insert([{
              id: authData.user.id,
              empresa_id: company.id,
              rol_id: parseInt(role),
              nombre: email.split('@')[0]
            }]);
          if (userError) throw userError;

          localStorage.setItem('user_session', JSON.stringify({ 
            id: authData.user.id, 
            email: email, 
            rol_id: role, 
            nombre: email.split('@')[0] 
          }));
          localStorage.setItem('empresa_id', company.id);

          if (role === '3') {
            navigate('/caja');
          } else {
            navigate('/admin');
          }
        }
      } catch (error) {
        console.error('Error en autenticación:', error);
        alert('Error en autenticación: ' + (error.message || error.details || JSON.stringify(error)));
      }
    } else {
      // Fallback de Simulación
      console.log('Ingresando (Simulación)...', { email, password, companyName, role });
      localStorage.setItem('user_session', JSON.stringify({ email, rol_id: role }));
      localStorage.setItem('empresa_id', 'd974df7e-8c31-4198-84bb-73132e4d0d0f');
      
      if (role === '3') {
        navigate('/caja');
      } else {
        navigate('/admin');
      }
    }
  };

  return (
    <div id="startup-container" style={{ display: 'flex', minHeight: '100vh', width: '100vw', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-base)', padding: '24px' }}>
      <div id="auth-card" className="card" style={{ width: '100%', maxWidth: '440px', display: 'block', padding: '40px 36px', position: 'relative', overflow: 'hidden' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          <span style={{
            fontFamily: "'Playfair Display', 'Georgia', serif",
            fontSize: '3.6rem',
            fontWeight: 700,
            fontStyle: 'italic',
            letterSpacing: '0.12em',
            background: 'linear-gradient(135deg, #e91e8c 0%, #ff6bb5 50%, #c2006e 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            display: 'inline-block',
            lineHeight: 1,
            filter: 'drop-shadow(0 2px 12px rgba(233,30,140,0.35))'
          }}>FOCA</span>
        </div>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', letterSpacing: '0.18em', textTransform: 'uppercase', marginBottom: '28px' }}>
          Sistema POS Multiempresa
        </p>

        <h3 id="auth-title" style={{ textAlign: 'center', marginBottom: '20px', fontSize: '1.1rem', color: 'var(--text-secondary)' }}>
          {isLogin ? 'Iniciar Sesión' : 'Registrar Empresa'}
        </h3>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group" id="group-company-name">
              <label>Nombre de la Empresa</label>
              <input type="text" className="form-control" placeholder="Mi Empresa S.A." value={companyName} onChange={e => setCompanyName(e.target.value)} required />
            </div>
          )}

          <div className="form-group">
            <label>Correo Electrónico</label>
            <input type="email" className="form-control" placeholder="correo@empresa.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          
          <div className="form-group">
            <label>Contraseña</label>
            <input type="password" className="form-control" placeholder="••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>

          {!isLogin && (
            <div className="form-group" id="group-role">
              <label>Rol Inicial</label>
              <select className="form-control" value={role} onChange={e => setRole(e.target.value)}>
                <option value="1">Super Administrador</option>
                <option value="2">Administrador</option>
              </select>
            </div>
          )}

          <button type="submit" id="btn-auth-submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px', padding: '14px', fontSize: '1rem', letterSpacing: '0.05em', background: 'linear-gradient(135deg, #e91e8c, #c2006e)', border: 'none', borderRadius: '12px', fontWeight: 600 }}>
            {isLogin ? 'Ingresar' : 'Crear Cuenta'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '18px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          <span id="auth-toggle-text">{isLogin ? '¿No tienes cuenta de empresa?' : '¿Ya tienes una cuenta?'}</span>&nbsp;
          <a href="#" id="auth-toggle-link" style={{ color: '#e91e8c', textDecoration: 'none', fontWeight: 600 }} onClick={(e) => { e.preventDefault(); setIsLogin(!isLogin); }}>
            {isLogin ? 'Registrar Empresa' : 'Iniciar Sesión'}
          </a>
        </p>

        <div style={{ position: 'absolute', bottom: '-40px', right: '-40px', width: '120px', height: '120px', background: 'radial-gradient(circle, rgba(233,30,140,0.15), transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }}></div>
      </div>
    </div>
  );
};

export default AuthPage;

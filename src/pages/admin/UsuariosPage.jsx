import React, { useState, useEffect } from 'react';
import { Search, UserPlus, Edit, Trash, X, Shield, ToggleLeft, ToggleRight, Check, RefreshCw } from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabase';

const UsuariosPage = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  
  // Form fields
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rolId, setRolId] = useState('3'); // 3 = Cajero by default
  const [activo, setActivo] = useState(true);

  const getEmpresaId = () => {
    return localStorage.getItem('empresa_id') || 'd974df7e-8c31-4198-84bb-73132e4d0d0f';
  };

  const loadUsers = async () => {
    setIsLoading(true);
    const client = getSupabaseClient();
    if (!client) {
      setIsLoading(false);
      return;
    }
    
    try {
      const { data, error } = await client
        .from('usuarios')
        .select('*')
        .eq('empresa_id', getEmpresaId())
        .order('creado_en', { ascending: false });
        
      if (error) throw error;
      setUsuarios(data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleOpenCreateModal = () => {
    setSelectedUser(null);
    setNombre('');
    setEmail('');
    setPassword('');
    setRolId('3');
    setActivo(true);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user) => {
    setSelectedUser(user);
    setNombre(user.nombre);
    setEmail(''); // Credentials won't be editable from here easily (managed by Supabase Auth)
    setPassword('');
    setRolId(String(user.rol_id));
    setActivo(user.activo);
    setIsModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    
    const client = getSupabaseClient();
    if (!client) {
      setIsSaving(false);
      return;
    }

    try {
      if (selectedUser) {
        // UPDATE Existing User (only metadata in 'usuarios' table)
        const { error } = await client
          .from('usuarios')
          .update({
            nombre,
            rol_id: parseInt(rolId),
            activo
          })
          .eq('id', selectedUser.id);

        if (error) throw error;
        alert('Usuario actualizado con éxito.');
      } else {
        // CREATE New Cashier / User (needs auth signup + inserting into 'usuarios')
        const url = localStorage.getItem('supabase_url');
        const key = localStorage.getItem('supabase_key');
        
        if (!url || !key) {
          throw new Error('Configuración de conexión no encontrada en el almacenamiento local.');
        }

        // Secondary non-persisting client instance to register new credentials without logging out current Admin
        const tempClient = window.supabase.createClient(url, key, {
          auth: {
            persistSession: false,
            autoRefreshToken: false
          }
        });

        // 1. Sign up auth record
        const { data: authData, error: authError } = await tempClient.auth.signUp({
          email,
          password
        });
        
        if (authError) throw authError;
        if (!authData.user) {
          throw new Error('El usuario no pudo ser creado en los registros de autenticación.');
        }

        // 2. Insert record in 'usuarios' table linking to auth uid
        const { error: dbError } = await client
          .from('usuarios')
          .insert([{
            id: authData.user.id,
            empresa_id: getEmpresaId(),
            rol_id: parseInt(rolId),
            nombre,
            activo
          }]);

        if (dbError) throw dbError;
        alert('Cajero/Usuario registrado con éxito.');
      }
      
      setIsModalOpen(false);
      loadUsers();
    } catch (err) {
      console.error('Error saving user:', err);
      alert('Error guardando usuario: ' + (err.message || JSON.stringify(err)));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteUser = async (user) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar al cajero/usuario "${user.nombre}"?`)) {
      const client = getSupabaseClient();
      if (!client) return;
      
      try {
        const { error } = await client
          .from('usuarios')
          .delete()
          .eq('id', user.id);
          
        if (error) throw error;
        
        alert('Usuario eliminado de la base de datos.');
        loadUsers();
      } catch (err) {
        console.error('Error deleting user:', err);
        alert('Error al eliminar usuario.');
      }
    }
  };

  const filteredUsers = usuarios.filter(u => 
    u.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>Gestión de Cajeros y Usuarios</h1>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--admin-text-muted)' }}>
            Cree, configure y administre los accesos y roles de su personal
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={loadUsers}>
            <RefreshCw size={16} />
            Actualizar
          </button>
          <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={handleOpenCreateModal}>
            <UserPlus size={16} />
            Nuevo Cajero / Usuario
          </button>
        </div>
      </div>

      {/* Filter and Table Card */}
      <div className="card" style={{ border: '1px solid var(--admin-border)', padding: 0 }}>
        
        {/* Search Input */}
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--admin-border)' }}>
          <div style={{ position: 'relative', maxWidth: '350px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Buscar por nombre..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '2.25rem', height: '36px' }}
            />
          </div>
        </div>

        {/* User list table */}
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Fecha Registro</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '3rem' }}>Cargando usuarios...</td></tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--admin-text-muted)' }}>
                    No se encontraron usuarios.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const roleName = String(user.rol_id) === '3' ? 'Cajero' : String(user.rol_id) === '2' ? 'Administrador' : 'Super Admin';
                  return (
                    <tr key={user.id} style={{ opacity: user.activo ? 1 : 0.6 }}>
                      <td style={{ fontWeight: 600 }}>{user.nombre}</td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem' }}>
                          <Shield size={14} style={{ color: 'var(--admin-text-muted)' }} />
                          {roleName}
                        </span>
                      </td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', color: user.activo ? 'var(--admin-success)' : 'var(--admin-danger)' }}>
                          {user.activo ? <Check size={14} /> : <X size={14} />}
                          {user.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>
                        {new Date(user.creado_en).toLocaleDateString()}
                      </td>
                      <td>
                        <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
                          <button className="btn-icon" onClick={() => handleOpenEditModal(user)} title="Editar">
                            <Edit size={16} />
                          </button>
                          <button className="btn-icon delete" onClick={() => handleDeleteUser(user)} title="Eliminar">
                            <Trash size={16} />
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

      {/* Edit/Create User Modal */}
      {isModalOpen && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
          <div className="card" style={{ width: '90%', maxWidth: '450px', padding: '1.5rem', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <button style={{ position: 'absolute', top: '1rem', right: '1rem', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--admin-text-muted)' }} onClick={() => setIsModalOpen(false)}>
              <X size={24} />
            </button>

            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>
              {selectedUser ? 'Editar Cajero/Usuario' : 'Registrar Nuevo Cajero / Usuario'}
            </h3>

            <form onSubmit={handleSaveUser} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
              
              <div className="form-group">
                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', fontWeight: 600 }}>Nombre Completo</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Ej: Juan Pérez" 
                  value={nombre} 
                  onChange={(e) => setNombre(e.target.value)}
                  required 
                />
              </div>

              {!selectedUser && (
                <>
                  <div className="form-group">
                    <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', fontWeight: 600 }}>Correo Electrónico (Acceso)</label>
                    <input 
                      type="email" 
                      className="form-input" 
                      placeholder="correo@empresa.com" 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', fontWeight: 600 }}>Contraseña Temporal</label>
                    <input 
                      type="password" 
                      className="form-input" 
                      placeholder="Mínimo 6 caracteres" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)}
                      required 
                    />
                  </div>
                </>
              )}

              <div className="form-group">
                <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', fontWeight: 600 }}>Rol del Usuario</label>
                <select 
                  className="form-input" 
                  value={rolId} 
                  onChange={(e) => setRolId(e.target.value)}
                  style={{ height: '38px' }}
                >
                  <option value="3">Cajero (Solo Acceso a POS)</option>
                  <option value="2">Administrador (Acceso Completo)</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Usuario Activo:</span>
                <button 
                  type="button" 
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 0 }}
                  onClick={() => setActivo(!activo)}
                >
                  {activo ? (
                    <ToggleRight size={36} style={{ color: 'var(--admin-primary)' }} />
                  ) : (
                    <ToggleLeft size={36} style={{ color: 'var(--admin-text-muted)' }} />
                  )}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid var(--admin-border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <button 
                  type="submit" 
                  className="btn-primary" 
                  style={{ flex: 1 }}
                  disabled={isSaving}
                >
                  {isSaving ? 'Guardando...' : 'Guardar Usuario'}
                </button>
                <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsuariosPage;

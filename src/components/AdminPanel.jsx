import React, { useState, useEffect } from 'react';
import AdminSide from './AdminSide';
import GestionProductos from './GestionProductos';
import GestionUsuarios from './GestionUsuarios';
import EditProducto from './EditProducto';
import EditUsuario from './EditUsuario';
import './AdminPanel.css';

const API_PRODUCTOS = (import.meta.env.VITE_API_URL || 'http://localhost:8081') + '/api/productos';
const API_USUARIOS = (import.meta.env.VITE_API_URL || 'http://localhost:8081') + '/api/usuarios';

const getAuthHeaders = () => {
  const sesion = JSON.parse(localStorage.getItem('sesionActiva') || 'null');
  const headers = { 'Content-Type': 'application/json' };
  if (sesion?.token) {
    headers['Authorization'] = `Bearer ${sesion.token}`;
  }
  return headers;
};

export default function AdminPanel({ productos = [], onActualizarProductos, onVolverTienda }) {
  const [usuarioActual] = useState(() => {
    try {
      const sesion = localStorage.getItem('sesionActiva');
      return sesion ? JSON.parse(sesion) : null;
    } catch {
      return null;
    }
  });

  const esSupervisor = usuarioActual?.rol === 'SUPERVISOR';
  const esComercial = usuarioActual?.rol === 'COMERCIAL';

  // SUPERVISOR entra directo a Usuarios; COMERCIAL entra a Productos
  const [tabActiva, setTabActiva] = useState(esSupervisor ? 'usuarios' : 'productos');
  const [usuarios, setUsuarios] = useState([]);
  const [productoEnEdicion, setProductoEnEdicion] = useState(null);
  const [usuarioEnEdicion, setUsuarioEnEdicion] = useState(null);

  const cargarUsuarios = async () => {
    try {
      const res = await fetch(API_USUARIOS, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setUsuarios(data);
      }
    } catch (error) {
      console.error('Error al cargar usuarios desde MongoDB:', error);
    }
  };

  useEffect(() => {
    if (esSupervisor) {
      cargarUsuarios();
    }
  }, [esSupervisor]);

  const llamarApi = async (url, opciones) => {
    const res = await fetch(url, {
      ...opciones,
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error(`Error ${res.status} en ${url}`);
  };

  const actualizarProductos = async (nuevos) => {
    try {
      const idsNuevos = new Set(nuevos.map((p) => p.id));
      const idsActuales = new Set(productos.map((p) => p.id));

      const eliminados = productos.filter((p) => !idsNuevos.has(p.id));
      const agregados = nuevos.filter((p) => !idsActuales.has(p.id));
      const editados = nuevos.filter((p) => {
        const antes = productos.find((a) => a.id === p.id);
        return antes && JSON.stringify(antes) !== JSON.stringify(p);
      });

      for (const p of eliminados) {
        await llamarApi(`${API_PRODUCTOS}/${p.id}`, { method: 'DELETE' });
      }
      for (const p of agregados) {
        const { id, ...datos } = p;
        await llamarApi(API_PRODUCTOS, { method: 'POST', body: JSON.stringify(datos) });
      }
      for (const p of editados) {
        await llamarApi(`${API_PRODUCTOS}/${p.id}`, { method: 'PUT', body: JSON.stringify(p) });
      }

      const res = await fetch(API_PRODUCTOS);
      onActualizarProductos(await res.json());
    } catch (e) {
      console.error(e);
      alert('No autorizado o error al guardar en el servidor. Revisa tu sesión y que el backend esté encendido.');
    }
  };

  const handleGuardarEdicionProducto = (prod, cerrar = true) => {
    setProductoEnEdicion(prod);
    if (cerrar) {
      actualizarProductos(productos.map((p) => (p.id === prod.id ? prod : p)));
      setProductoEnEdicion(null);
    }
  };

  const handleAbrirEdicionUsuario = (usr) => {
    setUsuarioEnEdicion({
      ...usr,
      rut: usr.run || usr.rut || '',
      rol: usr.rol || 'CLIENTE',
      direccion: typeof usr.direccion === 'object' && usr.direccion !== null
        ? usr.direccion
        : { calle: usr.direccion || '', comuna: '', region: '' }
    });
  };

  const handleGuardarEdicionUsuario = async (usr, cerrar = true) => {
    setUsuarioEnEdicion(usr);
    if (cerrar) {
      try {
        const res = await fetch(`${API_USUARIOS}/${usr.id}/rol`, {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify({ rol: usr.rol })
        });

        if (!res.ok) {
          alert('No autorizado o error al actualizar el rol en el servidor.');
          return;
        }

        await cargarUsuarios();

        if (usuarioActual && usuarioActual.id === usr.id) {
          localStorage.setItem('sesionActiva', JSON.stringify({ ...usuarioActual, rol: usr.rol }));
        }
        setUsuarioEnEdicion(null);
      } catch (e) {
        console.error(e);
        alert('Error de conexión al actualizar usuario.');
      }
    }
  };

  const handleEliminarUsuario = async (usr) => {
    if (usuarioActual && usuarioActual.id === usr.id) {
      alert('No puedes eliminar tu propia cuenta activa.');
      return;
    }

    if (window.confirm(`¿Deseas eliminar al usuario ${usr.nombre || usr.email}?`)) {
      try {
        const res = await fetch(`${API_USUARIOS}/${usr.id}`, {
          method: 'DELETE',
          headers: getAuthHeaders()
        });
        if (res.ok) {
          setUsuarios(usuarios.filter((u) => u.id !== usr.id));
        } else {
          alert('No autorizado o error al eliminar el usuario en el servidor.');
        }
      } catch (e) {
        console.error(e);
        alert('Error de conexión al eliminar usuario.');
      }
    }
  };

  return (
    <section className="admin-container text-white py-4 px-3">
      <div className="admin-header mb-4 pb-3 border-bottom border-secondary">
        <h2 className="admin-title text-warning fw-bold m-0">PANEL DE ADMINISTRACIÓN</h2>
        <span className="text-secondary small">Gestión modular de catálogo y cuentas</span>
      </div>

      <div className="admin-layout-grid">
        <div className="admin-main-content">
          <div className="admin-tabs d-flex gap-2 mb-4">
            { (esSupervisor || esComercial) && (
              <button
                type="button"
                onClick={() => setTabActiva('productos')}
                className={`admin-tab-btn ${tabActiva === 'productos' ? 'active' : ''}`}
              >
                <i className="bi bi-box-seam me-1"></i> Productos ({productos.length})
              </button>
            )}

            {esSupervisor && (
              <button
                type="button"
                onClick={() => setTabActiva('usuarios')}
                className={`admin-tab-btn ${tabActiva === 'usuarios' ? 'active' : ''}`}
              >
                <i className="bi bi-people me-1"></i> Usuarios ({usuarios.length})
              </button>
            )}
          </div>

          {tabActiva === 'productos' && ( esSupervisor || esComercial) && (
            <GestionProductos
              productos={productos}
              onActualizarProductos={actualizarProductos}
              onAbrirEdicion={setProductoEnEdicion}
            />
          )}

          {tabActiva === 'usuarios' && esSupervisor && (
            <GestionUsuarios
              usuarios={usuarios}
              onAbrirEdicion={handleAbrirEdicionUsuario}
              onEliminarUsuario={handleEliminarUsuario}
            />
          )}
        </div>

        <AdminSide
          usuarioActual={usuarioActual}
          totalProductos={productos.length}
          totalUsuarios={usuarios.length}
          onVolverTienda={onVolverTienda}
        />
      </div>

      <EditProducto
        producto={productoEnEdicion}
        onClose={() => setProductoEnEdicion(null)}
        onGuardar={handleGuardarEdicionProducto}
      />

      <EditUsuario
        usuario={usuarioEnEdicion}
        onClose={() => setUsuarioEnEdicion(null)}
        onGuardar={handleGuardarEdicionUsuario}
      />
    </section>
  );
}
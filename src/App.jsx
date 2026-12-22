import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import Hero from './components/Hero';
import Nosotros from './components/Nosotros';
import NosotrosDetalle from './components/NosotrosDetalle';
import Blogs from './components/Blogs';
import Contacto from './components/Contacto';
import Catalogo from './components/Catalogo';
import AdminPanel from './components/AdminPanel';
import Auth from './components/Auth';
import Carrito from './components/Carrito';
import { useCarrito } from './hooks/useCarrito';
import Footer from './components/Footer';
import BlogTallas from './components/BlogTallas';
import BlogCulturaPop from './components/BlogCulturaPop';
import './App.css';

export default function App() {
  const navigate = useNavigate();

  const { 
    carrito,
    mostrarCarrito, 
    setMostrarCarrito, 
    agregarProducto, 
    actualizarCantidad,
    eliminarProducto,
    totalUnidades 
  } = useCarrito();

  const [usuario, setUsuario] = useState(() => {
    try {
      const sesion = localStorage.getItem('sesionActiva');
      return sesion ? JSON.parse(sesion) : null;
    } catch {
      return null;
    }
  });

  const [mostrarAuth, setMostrarAuth] = useState(false);
  const [productos, setProductos] = useState([]);

  useEffect(() => {
    fetch((import.meta.env.VITE_API_URL || 'http://localhost:8081') + '/api/productos')
      .then((res) => {
        if (!res.ok) throw new Error('Error al cargar productos: ' + res.status);
        return res.json();
      })
      .then((data) => setProductos(data))
      .catch((err) => console.error(err));
  }, []);

  const handleCerrarSesion = () => {
    localStorage.removeItem('sesionActiva');
    setUsuario(null);
    navigate('/');
  };

  const puedeEntrarAdmin = usuario && (usuario.rol === 'SUPERVISOR' || usuario.rol === 'COMERCIAL');

  return (
    <div className="bg-dark text-white min-vh-100 d-flex flex-column">
      <Header 
        cantidadCarrito={totalUnidades} 
        onAbrirCarrito={() => setMostrarCarrito(true)}
        onAbrirAuth={() => setMostrarAuth(true)}
        usuarioActivo={usuario}
        onCerrarSesion={handleCerrarSesion}
      />

      <main className="flex-grow-1 pt-3">
        <Routes>
          <Route path="/" element={
            <>
              <Hero />
              <div className="container py-4">
                <h2 className="text-center text-warning fw-bold mb-4">COLECCIÓN DESTACADA</h2>
                <Catalogo onAgregarAlCarrito={agregarProducto} productos={productos} />
              </div>
              <Nosotros />
            </>
          } />

          <Route path="/productos" element={
            <div className="container py-4">
              <h2 className="text-center text-warning fw-bold mb-4">CATÁLOGO COMPLETO</h2>
              <Catalogo onAgregarAlCarrito={agregarProducto} productos={productos} />
            </div>
          } />

          <Route path="/nosotros" element={<NosotrosDetalle />} />
          <Route path="/blogs" element={<Blogs usuarioActivo={usuario} />} />
          <Route path="/blogs/tallas" element={<BlogTallas usuarioActivo={usuario} />} />
          <Route path="/blogs/cultura-pop" element={<BlogCulturaPop usuarioActivo={usuario} />} />
          <Route path="/contacto" element={<Contacto />} />

          <Route path="/carrito" element={
            <Carrito 
              items={carrito} 
              onActualizarCantidad={actualizarCantidad}
              onEliminar={eliminarProducto}
              onProcesarPago={() => alert('¡Procesando pedido!')}
            />
          } />
          
          <Route path="/admin" element={
            puedeEntrarAdmin ? (
              <AdminPanel 
                productos={productos}
                onActualizarProductos={setProductos}
                onVolverTienda={() => navigate('/')}
              />
            ) : (
              <Navigate to="/" replace />
            )
          } />

          <Route path="*" element={<h1 className="container py-5 text-center">Página no encontrada</h1>} />
        </Routes>
      </main>
      
      <Footer />
     
      <Auth
        visible={mostrarAuth} 
        onClose={() => setMostrarAuth(false)} 
        onLoginExitoso={(usr) => setUsuario(usr)} 
      />
    </div>
  );
}
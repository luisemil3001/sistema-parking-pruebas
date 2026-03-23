import React, { useState } from 'react';
import axios from 'axios'; // Importante: Asegúrate de tener instalado axios (npm install axios)

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      // --- AHORA SÍ CONECTAMOS CON EL BACKEND (PUERTO 5000) ---
      const response = await axios.post('http://localhost:5000/api/login', { 
        username, 
        password 
      });

      // Si el servidor responde con éxito, recibimos los datos del usuario
      if (response.data) {
        onLogin(response.data); // Pasamos el id, name y role que vienen de la DB
      }
    } catch (err) {
      // Si el servidor devuelve 401 (Incorrecto) o 500 (Error)
      if (err.response && err.response.status === 401) {
        setError('⚠️ USUARIO O CONTRASEÑA INCORRECTOS');
      } else {
        setError('⚠️ ERROR DE CONEXIÓN CON EL SERVIDOR');
      }
      console.error("Error en login:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#1a2332] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-[40px] p-10 shadow-2xl overflow-hidden border-b-8 border-blue-600">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-black text-blue-600 italic tracking-tighter">PARKING PRO 2026</h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Control de Acceso Real</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase ml-4">Usuario</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold focus:border-blue-500 outline-none transition-all"
              placeholder="Ingresa tu usuario"
            />
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase ml-4">Contraseña</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold focus:border-blue-500 outline-none transition-all"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-500 p-4 rounded-2xl text-[10px] font-bold text-center border border-red-100 animate-bounce">
              {error}
            </div>
          )}

          <button 
            type="submit"
            className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-sm uppercase shadow-xl shadow-blue-200 hover:bg-blue-700 hover:scale-[1.02] active:scale-95 transition-all"
          >
            Entrar al Sistema
          </button>
        </form>

        <p className="text-center text-[9px] font-bold text-slate-300 uppercase mt-12 tracking-widest">
          SISTEMA DE GESTIÓN V2.0 - DB CONECTADA
        </p>
      </div>
    </div>
  );
}

export default Login;
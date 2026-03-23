import React from 'react';

const RegistrationForm = ({ formData, onInputChange, onBlurSpot, onRegister }) => (
  <div className="bg-white p-6 rounded-[32px] shadow-sm border border-slate-100">
    <h2 className="text-[11px] font-black text-slate-400 uppercase mb-6 tracking-widest text-center">
      Registro de Entrada
    </h2>
    <div className="space-y-4">
      <input name="spotNumber" value={formData.spotNumber} onChange={onInputChange} onBlur={onBlurSpot} type="number" placeholder="N° Puesto" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold outline-none focus:border-blue-500" />
      <input name="plate" value={formData.plate} onChange={onInputChange} type="text" placeholder="PLACA" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold uppercase outline-none focus:border-blue-500" />
      <input name="driverId" value={formData.driverId} onChange={onInputChange} type="text" placeholder="Cédula" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold outline-none" />
      <input name="driverName" value={formData.driverName} onChange={onInputChange} type="text" placeholder="Nombre" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold outline-none" />
      <input name="driverPhone" value={formData.driverPhone} onChange={onInputChange} type="text" placeholder="Teléfono" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold outline-none" />
      <button onClick={onRegister} className="w-full py-4 bg-[#1d63ff] text-white rounded-2xl font-black text-sm uppercase shadow-lg hover:bg-blue-600 transition-all">
        REGISTRAR
      </button>
    </div>
  </div>
);

export default RegistrationForm;
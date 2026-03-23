import React, { useState, useEffect } from 'react';
import Login from './Login'; 
import './index.css'; 
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

function App() {
  const [user, setUser] = useState(null); 
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showTicket, setShowTicket] = useState(null); 

  const [showCloseShiftModal, setShowCloseShiftModal] = useState(false);
  const [currentShift, setCurrentShift] = useState(() => {
    const saved = localStorage.getItem('park_shift');
    return saved ? JSON.parse(saved) : null;
  });

  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('park_settings');
    return saved ? JSON.parse(saved) : {
      maxMinutes: 45, price: 5, extraMinutes: 30, extraPrice: 2, warningTime: 10, totalSpots: 20
    };
  });

  const [nextTicketNumber, setNextTicketNumber] = useState(() => {
    const saved = localStorage.getItem('park_ticket_count');
    return saved ? parseInt(saved) : 1; 
  });

  const [activeVehicles, setActiveVehicles] = useState(() => {
    const saved = localStorage.getItem('park_active');
    return saved ? JSON.parse(saved) : [];
  });

  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('park_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [formData, setFormData] = useState({ 
    plate: '', driverName: '', driverId: '', driverPhone: '', spotNumber: '' 
  });
  
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    localStorage.setItem('park_settings', JSON.stringify(settings));
    localStorage.setItem('park_active', JSON.stringify(activeVehicles));
    localStorage.setItem('park_history', JSON.stringify(history));
    localStorage.setItem('park_ticket_count', nextTicketNumber.toString());
    if (currentShift) localStorage.setItem('park_shift', JSON.stringify(currentShift));
    else localStorage.removeItem('park_shift');
  }, [settings, activeVehicles, history, nextTicketNumber, currentShift]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const handleCloseShift = async (physicalCash) => {
    const systemAmount = history.reduce((acc, item) => acc + item.totalPaid, 0);
    const difference = physicalCash - systemAmount;
    const ADMIN_AUTH_KEY = "admin123";

    if (difference !== 0) {
      alert(`⚠️ DESCUADRE DETECTADO: $${difference.toFixed(2)}`);
      const auth = prompt("LA CAJA NO CUADRA. Ingrese CLAVE DE ADMINISTRADOR para autorizar este cierre:");
      if (auth === null) return; 
      if (auth !== ADMIN_AUTH_KEY) {
        alert("❌ CLAVE INCORRECTA. El cierre ha sido bloqueado.");
        return;
      }
    }

    try {
      alert("Generando auditoría. Por favor, espere a que inicien las descargas...");
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Auditoria');
      sheet.columns = [
        { header: 'Ticket', key: 'id' }, { header: 'Placa', key: 'plate' },
        { header: 'Puesto', key: 'spot' }, { header: 'Monto', key: 'total' }
      ];
      history.forEach(h => sheet.addRow({ id: h.ticketId, plate: h.plate, spot: h.spotNumber, total: h.totalPaid }));
      sheet.addRow([]);
      sheet.addRow({ plate: 'TOTAL SISTEMA', total: systemAmount });
      sheet.addRow({ plate: 'TOTAL FÍSICO', total: physicalCash });
      sheet.addRow({ plate: 'DIFERENCIA', total: difference });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Auditoria_${user.name}_${Date.now()}.xlsx`;
      link.click();

      const doc = new jsPDF();
      doc.text(`Cierre de Caja - Operador: ${user.name}`, 14, 20);
      doc.autoTable({
        startY: 30,
        head: [['Ticket', 'Placa', 'Monto']],
        body: history.map(h => [h.ticketId, h.plate, `$${h.totalPaid.toFixed(2)}`]),
      });
      doc.save(`Reporte_Cierre_${Date.now()}.pdf`);

    } catch (error) {
      console.error("Error en reportes:", error);
    } finally {
      setTimeout(() => {
        setHistory([]);
        setCurrentShift(null);
        localStorage.removeItem('park_history');
        localStorage.removeItem('park_shift');
        setShowCloseShiftModal(false);
        setIsLoggedIn(false);
        setUser(null);
        alert("Turno finalizado con éxito. Sesión cerrada.");
      }, 1500); 
    }
  };

  const calculateBill = (v) => {
    let total = parseFloat(settings.price || 0);
    const extraBlocks = v.extraBlocks || 0;
    total += (extraBlocks * parseFloat(settings.extraPrice || 0));
    return total;
  };

  const sendWhatsApp = (v, type) => {
    if (!v.driverPhone) return alert("Error: No hay número de teléfono.");
    let msg = "";
    if (type === 'AVISO_10_MIN') {
      msg = `*NOTIFICACIÓN DE ESTACIONAMIENTO* 🚗\n\nEstimado(a) *${v.driverName}*,\nLe informamos que faltan *10 minutos* para que venza el tiempo base (Placa: *${v.plate}*).\n📍 Puesto: ${v.spotNumber}\n🕒 Entrada: ${v.entryTime}`;
    } else if (type === 'EXTRA') {
      msg = `*CONFIRMACIÓN DE TIEMPO EXTRA* ✅\n\nSe ha autorizado tiempo adicional para el vehículo *${v.plate}* en el puesto *${v.spotNumber}*.`;
    }
    const cleanPhone = v.driverPhone.replace(/\D/g, '');
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const registerEntry = () => {
    if (!formData.plate || !formData.spotNumber || !formData.driverId) {
        alert("Campos obligatorios: Placa, Puesto y Cédula.");
        return;
    }
    const now = new Date();
    setActiveVehicles([{
      ...formData,
      id: Date.now(),
      plate: formData.plate.toUpperCase(),
      entryTimestamp: now.getTime(),
      entryTime: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
      authorizedExtra: false,
      extraBlocks: 0 
    }, ...activeVehicles]);
    if(!currentShift) setCurrentShift({ startTime: now.toLocaleString(), operator: user.name });
    setFormData({ plate: '', driverName: '', driverId: '', driverPhone: '', spotNumber: '' });
  };

  const authorizeExtra = (id) => {
    setActiveVehicles(activeVehicles.map(v => 
      v.id === id ? { 
        ...v, 
        authorizedExtra: true, 
        extraBlocks: (v.extraBlocks || 0) + 1 
      } : v
    ));
  };

  const registerExit = (vehicle) => {
    const finalAmount = calculateBill(vehicle);
    const now = new Date();
    const duration = Math.floor((now.getTime() - vehicle.entryTimestamp) / 60000);
    const exitRecord = {
      ...vehicle,
      ticketId: nextTicketNumber,
      exitTime: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
      totalPaid: finalAmount,
      duration: duration,
      date: now.toLocaleDateString(),
      exitTimestamp: now.getTime() 
    };
    setHistory([exitRecord, ...history]);
    setActiveVehicles(activeVehicles.filter(v => v.id !== vehicle.id));
    setShowTicket(exitRecord); 
    setNextTicketNumber(prev => prev + 1);
  };

  const TicketModal = ({ data, onClose }) => {
    if (!data) return null;
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div id="printable-ticket" className="bg-white w-full max-w-sm rounded-[32px] overflow-hidden shadow-2xl animate-in">
          <div className="bg-slate-900 p-6 text-center text-white">
            <h2 className="text-xl font-black italic tracking-tighter uppercase">PARKING PRO 2026</h2>
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mt-1">
              Recibo de Pago #{String(data.ticketId).padStart(5, '0')}
            </p>
          </div>
          <div className="p-8 space-y-4 font-mono text-sm text-slate-700 border-b-2 border-dashed border-slate-200">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-400 uppercase text-[10px] font-bold">Fecha:</span>
              <span className="font-bold">{data.date}</span>
            </div>
            <div className="flex justify-between"><span>PLACA:</span><span className="font-black text-lg">{data.plate}</span></div>
            <div className="flex justify-between"><span>CONDUCTOR:</span><span className="text-right">{data.driverName || '---'}</span></div>
            <div className="flex justify-between"><span>PUESTO:</span><span className="font-bold"># {data.spotNumber}</span></div>
            <hr className="border-slate-100" />
            <div className="flex justify-between text-[12px]"><span>ENTRADA:</span><span>{data.entryTime}</span></div>
            <div className="flex justify-between text-[12px]"><span>SALIDA:</span><span>{data.exitTime}</span></div>
            <div className="flex justify-between font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded uppercase"><span>Duración:</span><span>{data.duration} MIN</span></div>
            <div className="flex justify-between text-2xl font-black text-slate-900 pt-4 border-t-2 border-slate-100"><span>TOTAL :</span><span>${data.totalPaid.toFixed(2)}</span></div>
          </div>
          <div className="p-6 bg-slate-50 flex gap-3 no-print">
            <button onClick={() => window.print()} className="flex-1 py-4 bg-[#1a2332] text-white rounded-2xl font-black text-[10px] uppercase shadow-lg">🖨️ IMPRIMIR</button>
            <button onClick={onClose} className="flex-1 py-4 bg-[#1d63ff] text-white rounded-2xl font-black text-[10px] uppercase shadow-lg">LISTO</button>
          </div>
        </div>
      </div>
    );
  };

  const filteredVehicles = activeVehicles.filter(v => 
    v.plate.toLowerCase().includes(searchTerm.toLowerCase()) || 
    v.spotNumber.toString().includes(searchTerm)
  );

  const cajaTotal = history.reduce((acc, item) => acc + item.totalPaid, 0);
  const availableSpots = Array.from({ length: settings.totalSpots || 0 }, (_, i) => i + 1)
    .filter(spot => !activeVehicles.some(v => Number(v.spotNumber) === spot));
  const isParkingFull = availableSpots.length === 0;

  if (!isLoggedIn) return <Login onLogin={(userData) => { setUser(userData); setIsLoggedIn(true); }} />;

  return (
    <div className="min-h-screen bg-[#f3f4f9] p-4 md:p-8 font-sans text-slate-800">
      
      {showTicket && <TicketModal data={showTicket} onClose={() => setShowTicket(null)} />}

      {showCloseShiftModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white p-8 rounded-[40px] w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-black text-center text-red-600 uppercase mb-6">Cierre de Auditoría</h2>
            <p className="text-center text-sm font-bold text-slate-400 mb-4 uppercase">Efectivo total en Sistema: ${cajaTotal.toFixed(2)}</p>
            <input type="number" id="physCash" placeholder="Monto Físico en Caja" className="w-full p-5 bg-slate-50 border-2 border-red-100 rounded-3xl text-3xl font-black text-center mb-6 outline-none focus:border-red-500" />
            <div className="flex gap-4">
              <button onClick={() => setShowCloseShiftModal(false)} className="flex-1 py-4 bg-slate-100 text-slate-400 rounded-2xl font-black uppercase text-[10px]">Cancelar</button>
              <button onClick={() => handleCloseShift(parseFloat(document.getElementById('physCash').value || 0))} className="flex-1 py-4 bg-red-600 text-white rounded-2xl font-black uppercase text-[10px] shadow-lg shadow-red-200">Generar Reportes y Salir</button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        <header className="bg-[#1a2332] rounded-3xl p-6 mb-8 text-white shadow-xl flex flex-wrap justify-between items-center border-b-4 border-blue-500 gap-4">
          <div className="flex items-center gap-4">
              <button onClick={() => { setIsLoggedIn(false); setUser(null); }} className="bg-red-500 hover:bg-red-600 text-[10px] font-black px-4 py-2 rounded-xl uppercase transition-all shadow-lg shadow-red-500/20">Salir</button>
              <div>
                <h1 className="text-2xl font-black text-blue-400 italic leading-none tracking-tighter">PARKING PRO 2026</h1>
                <p className="text-[10px] font-bold text-slate-400 uppercase mt-1 tracking-widest">
                 {activeVehicles.length} Activos | 
                 <span className={availableSpots.length <= 3 && availableSpots.length > 0 ? 'alert-low-spots mx-1' : 'mx-1'}>
                    {availableSpots.length} Disponibles
                 </span>
                 <span className="ml-2 text-blue-500">| {user?.name} ({user?.role})</span>
                </p>
              </div>
          </div>

          <div className={`flex flex-wrap gap-4 items-center bg-[#252f3f] px-4 py-3 rounded-2xl border border-slate-700 ${user?.role !== 'admin' ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="text-center"><p className="text-[8px] text-slate-400 font-bold mb-1 uppercase">Puestos</p><input type="number" disabled={user?.role !== 'admin'} value={settings.totalSpots} onChange={e => setSettings({...settings, totalSpots: parseInt(e.target.value) || 0})} className="bg-transparent text-white font-bold text-lg w-10 text-center outline-none" /></div>
            <div className="h-8 w-px bg-slate-600"></div>
            <div className="text-center"><p className="text-[8px] text-blue-400 font-bold mb-1 uppercase">Base (min)</p><input type="number" disabled={user?.role !== 'admin'} value={settings.maxMinutes} onChange={e => setSettings({...settings, maxMinutes: parseInt(e.target.value) || 0})} className="bg-transparent text-white font-bold text-lg w-12 text-center outline-none" /></div>
            <div className="h-8 w-px bg-slate-600"></div>
            <div className="text-center"><p className="text-[8px] text-green-400 font-bold mb-1 uppercase">Base $</p><input type="number" disabled={user?.role !== 'admin'} value={settings.price} onChange={e => setSettings({...settings, price: e.target.value})} className="bg-transparent text-white font-bold text-lg w-10 text-center outline-none" /></div>
            <div className="h-8 w-px bg-slate-600"></div>
            <div className="text-center"><p className="text-[8px] text-yellow-400 font-bold mb-1 uppercase">Extra (min)</p><input type="number" disabled={user?.role !== 'admin'} value={settings.extraMinutes} onChange={e => setSettings({...settings, extraMinutes: parseInt(e.target.value) || 0})} className="bg-transparent text-white font-bold text-lg w-10 text-center outline-none" /></div>
            <div className="h-8 w-px bg-slate-600"></div>
            <div className="text-center"><p className="text-[8px] text-orange-500 font-bold mb-1 uppercase">Extra $</p><input type="number" disabled={user?.role !== 'admin'} value={settings.extraPrice} onChange={e => setSettings({...settings, extraPrice: e.target.value})} className="bg-transparent text-white font-bold text-lg w-10 text-center outline-none" /></div>
          </div>

          <div className="text-right font-mono font-bold text-xl uppercase text-slate-400">
            {currentTime.toLocaleTimeString([], { hour12: true })}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-6 rounded-[32px] shadow-sm border border-slate-100">
              <h2 className="text-[11px] font-black text-slate-400 uppercase mb-6 tracking-widest text-center">Registro de Entrada</h2>
              <div className="space-y-4">
                <div className="relative">
                  <label className="text-[10px] font-black text-blue-500 uppercase ml-2 mb-1 block">Asignar Puesto</label>
                  <select name="spotNumber" disabled={isParkingFull} value={formData.spotNumber} onChange={handleInputChange} className={`w-full p-4 border-2 rounded-2xl font-bold outline-none appearance-none transition-colors ${isParkingFull ? 'bg-red-50 border-red-100 text-red-400' : 'bg-blue-50 border-blue-100 text-slate-700 focus:border-blue-500'}`}>
                    <option value="">{isParkingFull ? "PARKING LLENO" : "Seleccione Puesto..."}</option>
                    {availableSpots.map(spot => <option key={spot} value={spot}>Puesto #{spot}</option>)}
                  </select>
                </div>
                <input name="plate" value={formData.plate} onChange={handleInputChange} type="text" placeholder="PLACA" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold uppercase outline-none" />
                <input name="driverId" value={formData.driverId} onChange={handleInputChange} type="text" placeholder="Cédula" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold outline-none" />
                <input name="driverName" value={formData.driverName} onChange={handleInputChange} type="text" placeholder="Nombre" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold outline-none" />
                <input name="driverPhone" value={formData.driverPhone} onChange={handleInputChange} type="text" placeholder="Teléfono" className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold outline-none" />
                <button onClick={registerEntry} disabled={isParkingFull} className={`w-full py-4 rounded-2xl font-black text-sm uppercase shadow-lg transition-all ${isParkingFull ? 'bg-slate-300 text-white shadow-none' : 'bg-[#1d63ff] text-white'}`}>
                  {isParkingFull ? "CAPACIDAD MÁXIMA" : "REGISTRAR ENTRADA"}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredVehicles.map(v => {
                const now = currentTime.getTime();
                const entry = v.entryTimestamp;
                const elapsedMs = now - entry;
                
                const extraBlocks = v.extraBlocks || 0;
                const totalAllowedMin = Number(settings.maxMinutes) + (extraBlocks * Number(settings.extraMinutes));
                const totalAllowedMs = totalAllowedMin * 60000;
                const remainingMs = totalAllowedMs - elapsedMs;

                const displayMin = Math.max(0, Math.floor(Math.abs(remainingMs) / 60000));
                const displaySec = Math.max(0, Math.floor((Math.abs(remainingMs) % 60000) / 1000));
                const timeString = `${displayMin}:${displaySec < 10 ? '0' : ''}${displaySec}`;

                const isOvertime = remainingMs <= 0;
                const isNearVencimiento = !isOvertime && (remainingMs <= 600000); 
                const bill = calculateBill(v);

                return (
                  <div key={v.id} className={`rounded-[40px] border-2 transition-all overflow-hidden ${isOvertime ? 'border-red-500 bg-red-50' : isNearVencimiento ? 'border-orange-400 bg-orange-50 animate-pulse' : 'bg-white border-white shadow-md'}`}>
                    <div className={`p-4 flex justify-between items-center ${isOvertime ? 'bg-red-600' : isNearVencimiento ? 'bg-orange-500' : 'bg-[#1a2332]'} text-white`}>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-xs px-3">Puesto {v.spotNumber}</span>
                        {/* NUEVO: INDICADOR DE EXTRAS */}
                        {extraBlocks > 0 && (
                          <span className="bg-yellow-400 text-black text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                            {extraBlocks} Extra
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-2xl">
                         {isOvertime ? `+ ${timeString}` : timeString}
                      </span>
                    </div>
                    <div className="p-7">
                      <div className="flex justify-between items-start mb-6">
                        <div>
                           <p className="text-4xl font-black text-slate-800 tracking-tighter leading-none">{v.plate}</p>
                           {/* OPCIONAL: MOSTRAR ID SI EXISTE */}
                           <p className="text-[10px] text-slate-400 font-bold mt-1">ID: {v.driverId}</p>
                        </div>
                        <div className="text-right"><p className="text-3xl font-black text-slate-900">${bill.toFixed(2)}</p></div>
                      </div>
                      <div className="space-y-3">
                        {isNearVencimiento && <button onClick={() => sendWhatsApp(v, 'AVISO_10_MIN')} className="w-full py-3 bg-white border-2 border-orange-500 text-orange-600 rounded-xl font-black text-[10px] uppercase">📲 Notificar WhatsApp</button>}
                        
                        <div className="grid grid-cols-2 gap-2">
                            <button onClick={() => registerExit(v)} className={`font-bold py-3 rounded-xl text-[10px] uppercase transition-all ${isOvertime ? 'bg-slate-200 text-slate-800' : 'col-span-2 bg-slate-900 text-white py-4 text-xs'}`}>
                              {isOvertime ? 'Cobrar' : 'PAGAR Y FINALIZAR'}
                            </button>
                            
                            {isOvertime && (
                              <button 
                                onClick={() => { authorizeExtra(v.id); sendWhatsApp(v, 'EXTRA'); }} 
                                className="bg-red-600 text-white font-bold py-3 rounded-xl text-[10px] uppercase shadow-lg shadow-red-200 hover:scale-105 active:scale-95 transition-all"
                              >
                                +{extraBlocks + 1}º Tiempo Extra
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-[40px] shadow-sm border border-slate-100 overflow-hidden">
              <div className="p-8 border-b bg-slate-50 flex flex-wrap justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                    <h3 className="font-black text-slate-800 uppercase text-sm">Resumen de Turno</h3>
                    {history.length > 0 && (
                      <button onClick={() => setShowCloseShiftModal(true)} className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-black px-4 py-2 rounded-xl uppercase shadow-lg shadow-red-200 transition-all">
                        Cerrar Caja
                      </button>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="bg-blue-600 px-6 py-2 rounded-2xl text-white shadow-lg">
                    <span className="text-[10px] font-bold uppercase opacity-80 block leading-none text-center">Caja Total</span>
                    <span className="text-xl font-black">${cajaTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[10px] font-bold text-slate-400 uppercase border-b">
                      <th className="p-6">Ticket</th><th className="p-6">Vehículo</th><th className="p-6">Puesto</th><th className="p-6">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.map((h, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="p-6 font-mono font-bold text-blue-600 text-xs">#{String(h.ticketId || 0).padStart(5, '0')}</td>
                        <td className="p-6 font-black text-slate-800">{h.plate}</td>
                        <td className="p-6"><span className="bg-slate-100 px-3 py-1 rounded-full text-[10px] font-black">{h.spotNumber}</span></td>
                        <td className="p-6 font-black text-slate-900">${h.totalPaid.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
import React from 'react';

const VehicleCard = ({ vehicle, currentTime, settings, onCalculateBill, onSendWhatsApp, onAuthorize, onExit }) => {
  // 1. Calculamos el tiempo transcurrido total
  const elapsedMin = Math.floor((currentTime.getTime() - vehicle.entryTimestamp) / 60000);
  
  // 2. LÓGICA CÍCLICA: 
  // Si no hay extra, el límite es maxMinutes. 
  // Si hay extra, el límite sube según cuántos bloques se hayan autorizado.
  const extraBlocks = vehicle.extraBlocks || 0; // Debemos asegurar que este dato venga de la DB
  const currentLimit = settings.maxMinutes + (extraBlocks * settings.extraMinutes);
  
  const isOvertime = elapsedMin >= currentLimit;
  const minutesLeft = currentLimit - elapsedMin;
  const isNearVencimiento = !isOvertime && (minutesLeft <= 2); // Bajé a 2 min para que sea más real según tu captura
  
  const bill = onCalculateBill(vehicle);

  // 3. COLORES DINÁMICOS
  // Si ya pasó el límite actual, se pone rojo pidiendo "AUTORIZAR" de nuevo
  const needsReauthorization = isOvertime;

  const statusClass = needsReauthorization ? 'border-red-500 bg-red-50' : 
                      isNearVencimiento ? 'border-orange-400 bg-orange-50 animate-pulse' : 
                      extraBlocks > 0 ? 'border-yellow-400 bg-yellow-50' : 'bg-white border-white shadow-md';

  const headerClass = needsReauthorization ? 'bg-red-600' : 
                      isNearVencimiento ? 'bg-orange-500' : 
                      extraBlocks > 0 ? 'bg-yellow-500' : 'bg-[#1a2332]';

  return (
    <div className={`rounded-[40px] border-2 transition-all overflow-hidden ${statusClass} mb-4`}>
      <div className={`p-4 flex justify-between items-center ${headerClass} text-white`}>
        <span className="font-black text-xs uppercase tracking-widest px-3">Puesto {vehicle.spotNumber}</span>
        <span className="font-mono font-bold text-2xl">
          {/* Mostramos el tiempo restante para el bloque actual */}
          {minutesLeft > 0 ? `${minutesLeft}:${String(59 - Math.floor((currentTime/1000)%60)).padStart(2,'0')}` : "0:00"}
        </span>
      </div>
      
      <div className="p-7">
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="text-4xl font-black text-slate-800 tracking-tighter leading-none">{vehicle.plate}</p>
            <p className="text-[11px] text-slate-500 font-bold mt-2 uppercase">{vehicle.driverName}</p>
            {extraBlocks > 0 && (
              <p className="text-[9px] text-yellow-600 font-black mt-1 uppercase">✨ {extraBlocks} Bloque(s) Extra</p>
            )}
          </div>
          <p className="text-3xl font-black text-slate-900">${bill.toFixed(2)}</p>
        </div>

        <div className="space-y-3">
          {isNearVencimiento && (
            <button 
              onClick={() => onSendWhatsApp(vehicle, 'AVISO_TERMINO')} 
              className="w-full py-3 bg-white border-2 border-orange-500 text-orange-600 rounded-xl font-black text-[10px] uppercase flex items-center justify-center gap-2 hover:bg-orange-500 hover:text-white transition-all"
            >
              📲 Faltan {minutesLeft} min - Enviar Aviso
            </button>
          )}

          {needsReauthorization ? (
            <div className="bg-red-100 p-4 rounded-3xl border border-red-200 text-center">
              <p className="text-red-700 font-black text-[10px] uppercase mb-3 italic">¿AUTORIZAR MÁS TIEMPO?</p>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => onExit(vehicle)} 
                  className="bg-white text-red-600 font-bold py-3 rounded-xl text-[10px] uppercase border border-red-200 hover:bg-red-50"
                >
                  Cobrar
                </button>
                <button 
                  onClick={() => onAuthorize(vehicle.id)} 
                  className="bg-red-600 text-white font-bold py-3 rounded-xl text-[10px] uppercase hover:bg-red-700 shadow-lg"
                >
                  Autorizar
                </button>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => onExit(vehicle)} 
              className="w-full py-4 bg-slate-900 text-white font-black rounded-2xl hover:bg-red-600 transition-all uppercase text-xs shadow-xl"
            >
              PAGAR Y FINALIZAR
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default VehicleCard;
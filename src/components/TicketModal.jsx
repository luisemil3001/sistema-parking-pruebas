import React from 'react';

/**
 * Component to display and print the payment receipt.
 * Optimized for thermal printers (80mm/58mm).
 */
const TicketModal = ({ data, onClose }) => {
  if (!data) return null;

  // Data Normalization / Normalización de datos
  const ticketId = data.ticket_number || data.ticketNumber || 0;
  const date = data.exit_date || data.date || new Date().toLocaleDateString();
  const plate = data.plate || '---';
  const driver = data.driver_name || data.driverName || '---';
  const spot = data.spot_number || data.spotNumber || '---';
  const entry = data.entry_time || data.entryTime || '--:--';
  const exit = data.exit_time || data.exitTime || '--:--';
  
  // Se prioriza el total final calculado con extras
  const duration = data.duration_minutes || data.duration || 0;
  
  // Validation: Ensure total is treated as a number
  const totalValue = data.totalPaid !== undefined ? data.totalPaid : (data.total_paid || 0);
  const total = parseFloat(totalValue);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4 no-print-overlay">
      <style>
        {`
          @media print {
            body * { visibility: hidden; }
            #printable-ticket, #printable-ticket * { visibility: visible; }
            #printable-ticket { 
              position: absolute; 
              left: 0; 
              top: 0; 
              width: 100%; 
              max-width: 80mm; 
              margin: 0; 
              padding: 0;
              box-shadow: none;
            }
            .no-print { display: none !important; }
            .no-print-overlay { background: none !important; backdrop-filter: none !important; }
          }
        `}
      </style>

      <div id="printable-ticket" className="bg-white w-full max-w-sm rounded-[32px] overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300 border border-slate-200">
        
        <div className="bg-slate-900 p-6 text-center text-white">
          <h2 className="text-xl font-black italic tracking-tighter">PARKING PRO 2026</h2>
          <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mt-1">
            Recibo de Pago #{String(ticketId).padStart(5, '0')}
          </p>
        </div>
        
        <div className="p-8 space-y-4 font-mono text-sm text-slate-700">
          <div className="flex justify-between border-b border-slate-100 pb-2">
            <span className="text-slate-400 uppercase text-[10px] font-bold">Fecha:</span>
            <span className="font-bold">{date}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-slate-400">PLACA:</span>
            <span className="font-black text-2xl text-slate-900 tracking-tighter">{plate}</span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-[10px] font-bold text-slate-400">CONDUCTOR:</span>
            <span className="text-right font-bold uppercase text-[11px] max-w-[150px] truncate">{driver}</span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-[10px] font-bold text-slate-400">PUESTO:</span>
            <span className="font-bold"># {spot}</span>
          </div>
          
          <div className="border-t border-dashed border-slate-200 pt-4 space-y-2">
            <div className="flex justify-between text-[11px]">
              <span>HORA ENTRADA:</span>
              <span className="font-bold">{entry}</span>
            </div>
            
            <div className="flex justify-between text-[11px]">
              <span>HORA SALIDA:</span>
              <span className="font-bold">{exit}</span>
            </div>
            
            <div className="flex justify-between font-bold text-blue-700 bg-blue-50 px-3 py-2 rounded-xl mt-2">
              <span className="text-[10px]">TIEMPO TOTAL:</span>
              <span>{duration} MIN</span>
            </div>
          </div>
          
          <div className="flex justify-between items-end text-3xl font-black text-slate-900 pt-6 border-t-4 border-double border-slate-100">
            <span className="text-sm pb-1">TOTAL:</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <div className="text-[9px] text-center text-slate-400 font-bold pt-4 uppercase tracking-tighter italic">
            *** Gracias por su confianza ***
          </div>
        </div>
        
        <div className="p-6 bg-slate-50 flex gap-3 no-print">
          <button 
            onClick={handlePrint} 
            className="flex-1 py-4 bg-slate-800 text-white rounded-2xl font-black text-[10px] uppercase shadow-lg hover:bg-slate-700 transition-all active:scale-95"
          >
            🖨️ Imprimir Ticket
          </button>
          <button 
            onClick={onClose} 
            className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-lg hover:bg-blue-500 transition-all active:scale-95"
          >
            Finalizar
          </button>
        </div>
      </div>
    </div>
  );
};

export default TicketModal;
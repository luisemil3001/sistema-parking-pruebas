/**
 * Servicio para la gestión de reportes y exportación de datos
 * Todos los comentarios en español como solicitaste.
 */

export const ReportService = {
  
  // Genera y descarga el reporte en formato CSV
  downloadCSV: (history) => {
    if (!history || history.length === 0) {
      alert("No hay datos para exportar.");
      return;
    }

    const headers = "Ticket,Fecha,Placa,Conductor,ID_Conductor,Puesto,Duracion(min),TotalPaid\n";
    
    const rows = history.map(h => [
      h.ticketId,
      h.date,
      h.plate,
      h.driverName || 'N/A',
      h.driverId || 'N/A',
      h.spotNumber,
      h.duration,
      h.totalPaid.toFixed(2)
    ].join(",")).join("\n");

    const csvContent = "data:text/csv;charset=utf-8," + headers + rows;
    const encodedUri = encodeURI(csvContent);
    
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Reporte_Parking_${new Date().toLocaleDateString().replace(/\//g, '-')}.csv`);
    document.body.appendChild(link);
    
    link.click();
    document.body.removeChild(link);
  },

  // Calcula estadísticas rápidas para el resumen
  calculateStats: (history) => {
    return {
      totalCaja: history.reduce((acc, item) => acc + item.totalPaid, 0),
      totalVehiculos: history.length,
      promedioCobro: history.length > 0 
        ? (history.reduce((acc, item) => acc + item.totalPaid, 0) / history.length).toFixed(2) 
        : 0
    };
  }
};
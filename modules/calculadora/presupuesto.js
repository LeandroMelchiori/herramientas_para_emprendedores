/* Presupuesto en PDF para mandarle al cliente (solo servicios).
   Muestra lo que paga el cliente; nunca los costos ni la ganancia. Requiere jsPDF y app.js. */

function abrirPresupuesto() {
  const fecha = document.getElementById('presupuesto-fecha');
  if (fecha) fecha.textContent = new Date().toLocaleDateString('es-AR');
  abrirModal('modal-presupuesto');
  document.getElementById('presupuesto-cliente').focus();
}

/* Arma las líneas del presupuesto a partir del cálculo actual. */
function lineasPresupuesto(c, d) {
  const nombre = document.getElementById('nombre-producto').value.trim() || 'Servicio';
  const incluye = estado.servicios
    .map(s => (s.nombre || '').trim())
    .filter(Boolean);
  const lineas = [];
  const personas = Math.round(Number(d.personas) || 1);
  if (d.porPersona && personas > 1) {
    lineas.push({ texto: `${nombre} para ${personas} personas`, detalle: `${fmt(c.precioVenta / personas)} por persona`, monto: c.precioVenta });
  } else {
    lineas.push({ texto: nombre, detalle: '', monto: c.precioVenta });
  }
  return { nombre, incluye, lineas, total: c.precioVenta };
}

function descargarPresupuesto() {
  const c = calcular();
  if (!(c.precioVenta > 0)) { mostrarToast('Primero calculá el precio'); return; }
  const { jsPDF } = window.jspdf;
  const cliente = document.getElementById('presupuesto-cliente').value.trim();
  const dias    = Math.max(1, Math.round(Number(document.getElementById('presupuesto-validez').value) || 15));
  const nota    = document.getElementById('presupuesto-nota').value.trim();
  const d       = datosParaCalculo();
  const datos   = lineasPresupuesto(c, d);
  const hoy     = new Date();
  const vence   = new Date(hoy.getTime() + dias * 86400000);

  const doc = new jsPDF();
  const cNaranja = [192, 92, 26], cGris = [80, 80, 80], cClaro = [150, 150, 150], cBorde = [220, 220, 220];
  let y = 0;
  const checkY = (esp = 12) => { if (y + esp > 272) { doc.addPage(); y = 18; } };

  doc.setFillColor(...cNaranja); doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
  doc.text('Presupuesto', 14, 19);
  doc.setFontSize(9); doc.setFont('helvetica', 'normal');
  doc.text(`Fecha: ${hoy.toLocaleDateString('es-AR')}`, 196, 15, { align: 'right' });
  doc.text(`Válido hasta: ${vence.toLocaleDateString('es-AR')}`, 196, 22, { align: 'right' });
  y = 42;

  if (cliente) {
    doc.setTextColor(...cClaro); doc.setFontSize(9); doc.text('PARA', 14, y); y += 6;
    doc.setTextColor(...cGris); doc.setFontSize(12); doc.setFont('helvetica', 'bold');
    doc.text(cliente, 14, y); y += 10;
  }

  /* Tabla de conceptos */
  doc.setFillColor(253, 240, 232); doc.rect(14, y - 5, 182, 8, 'F');
  doc.setTextColor(...cNaranja); doc.setFontSize(9); doc.setFont('helvetica', 'bold');
  doc.text('CONCEPTO', 16, y); doc.text('IMPORTE', 194, y, { align: 'right' }); y += 10;

  datos.lineas.forEach(l => {
    checkY(16);
    doc.setTextColor(...cGris); doc.setFontSize(11); doc.setFont('helvetica', 'bold');
    doc.text(doc.splitTextToSize(l.texto, 130), 16, y);
    doc.text(fmt(l.monto), 194, y, { align: 'right' }); y += 6;
    if (l.detalle) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...cClaro); doc.text(l.detalle, 16, y); y += 6; }
  });

  if (datos.incluye.length) {
    checkY(10);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...cGris);
    const txt = doc.splitTextToSize(`Incluye: ${datos.incluye.join(', ')}.`, 175);
    doc.text(txt, 16, y); y += txt.length * 5 + 2;
  }
  if (d.traslado && d.traslado.activo && c.totalTraslado > 0) {
    checkY(8);
    doc.setFontSize(9); doc.setTextColor(...cGris); doc.text('Incluye el traslado a domicilio.', 16, y); y += 7;
  }

  y += 2; doc.setDrawColor(...cBorde); doc.line(14, y, 196, y); y += 9;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...cGris);
  doc.text('Total', 16, y);
  doc.setTextColor(...cNaranja); doc.text(fmt(datos.total), 194, y, { align: 'right' }); y += 12;

  if (c.paquete) {
    checkY(22);
    doc.setFillColor(246, 246, 246); doc.rect(14, y - 6, 182, 18, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...cGris);
    doc.text(`Paquete de ${c.paquete.sesiones} sesiones: ${fmt(c.paquete.total)}`, 18, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    const ahorro = c.paquete.descuento > 0 ? ` Ahorrás ${fmt(c.paquete.ahorro)}.` : '';
    doc.text(`Cada sesión sale ${fmt(c.paquete.porSesion)}.${ahorro}`, 18, y + 6);
    y += 20;
  }

  if (nota) {
    checkY(16);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...cClaro); doc.text('NOTA', 14, y); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setTextColor(...cGris);
    const txt = doc.splitTextToSize(nota, 182);
    checkY(txt.length * 5);
    doc.text(txt, 14, y); y += txt.length * 5 + 4;
  }

  doc.setFontSize(8); doc.setTextColor(...cClaro);
  doc.text(`Precio válido por ${dias} día${dias === 1 ? '' : 's'}.`, 14, 280);

  const archivo = (cliente || datos.nombre).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cliente';
  doc.save(`presupuesto-${archivo}.pdf`);
  cerrarModal('modal-presupuesto');
  mostrarToast('Presupuesto descargado');
}

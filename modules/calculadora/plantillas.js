/* Ejemplos por rubro para servicios.
   Solo cargan nombres y cantidades: los precios quedan en blanco porque cambian según la zona y el momento. */
const PLANTILLAS_SERVICIO = {
  peluqueria: {
    nombre: 'Corte y peinado',
    horas: 1,
    insumos: [['Shampoo', 0.05], ['Acondicionador', 0.05], ['Toalla descartable', 1]],
    gastos: [['Luz y agua', 1], ['Alquiler del sillón', 1]],
  },
  manicuria: {
    nombre: 'Manicuría semipermanente',
    horas: 1.5,
    insumos: [['Esmalte', 0.1], ['Removedor', 0.05], ['Lima descartable', 1], ['Algodón', 0.02]],
    gastos: [['Luz', 1.5], ['Alquiler del espacio', 1.5]],
  },
  clases: {
    nombre: 'Clase particular',
    horas: 1,
    insumos: [['Fotocopias', 5]],
    gastos: [['Internet', 1]],
  },
  arreglos: {
    nombre: 'Arreglo a domicilio',
    horas: 2,
    insumos: [['Repuestos', 1], ['Tornillos y tarugos', 1]],
    gastos: [['Desgaste de herramientas', 2]],
  },
  diseno: {
    nombre: 'Diseño de publicaciones para redes',
    horas: 4,
    insumos: [['Imágenes o tipografías de pago', 1]],
    gastos: [['Programas de diseño', 4], ['Internet', 4]],
  },
  catering: {
    nombre: 'Servicio de catering',
    horas: 6,
    insumos: [['Ingredientes', 1], ['Descartables', 1], ['Hielo', 1]],
    gastos: [['Ayudante', 6], ['Gas', 6]],
  },
};

/* Carga el ejemplo elegido en el cálculo. Si ya hay filas cargadas, pregunta antes de reemplazarlas. */
function usarPlantilla(clave) {
  const plantilla = PLANTILLAS_SERVICIO[clave];
  const selector = document.getElementById('plantilla-rubro');
  if (!plantilla) return;
  const hayFilas = estado.insumos.some(i => i.nombre.trim() || i.precio > 0)
    || estado.servicios.some(s => s.nombre.trim() || s.precio > 0);
  if (hayFilas && !confirm('El ejemplo reemplaza los materiales y gastos que cargaste. ¿Seguís?')) {
    selector.value = '';
    return;
  }
  const nombre = document.getElementById('nombre-producto');
  if (!nombre.value.trim()) nombre.value = plantilla.nombre;
  document.getElementById('horas-trabajo').value = plantilla.horas;
  estado.insumos = plantilla.insumos.map(([n, cantidad]) => ({ ...filaInsumoVacia(), nombre: n, cantidad }));
  estado.servicios = plantilla.gastos.map(([n, horas]) => ({ nombre: n, horas, precio: 0 }));
  estado.soloServicios = false;
  selector.value = '';
  sincronizarUIToggle();
  renderizarFilas();
  actualizar();
  mostrarToast('Ejemplo cargado: completá los precios');
}

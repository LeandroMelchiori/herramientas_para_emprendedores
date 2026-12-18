/* ============================================================
   calculadora/index.html — Lógica principal
   ============================================================ */

const MAX_FILAS      = 10;
const AUTOSAVE_SCHEMA = 2;  // incrementar si cambia la estructura del autosave

/* true después de guardar un proyecto en esta sesión; se usa para la advertencia de salida */
let proyectoGuardadoEnSesion = false;
let _pagProyectos = 1;
let _filtroProyectos = '';
let proyectoActivoId         = null;  // id del proyecto cargado (null = cálculo nuevo)
let proyectoActivoNombre     = '';    // nombre del proyecto activo para el modal

/* 5 filas vacías para que el emprendedor pueda empezar a llenar de inmediato */
const filaInsumoVacia  = () => ({ nombre: '', cantidad: 1, precio: 0, materialId: null, unidad: '' });
const filaServicioVacia = () => ({ nombre: '', horas: 1, precio: 0 });
const FILAS_INICIALES  = 5;

const estado = {
  insumos:       Array.from({ length: FILAS_INICIALES }, filaInsumoVacia),
  servicios:     Array.from({ length: FILAS_INICIALES }, filaServicioVacia),
  margen:        50,
  modo:          'slider', // 'slider' | 'precio'
  soloServicios: false,    // emprendedores que no usan materiales
  ivaActivo:     false,    // mostrar precio con IVA incluido
  tipo:          'producto', // 'producto' o 'servicio'; los proyectos viejos son productos
  horasSemana:   0,          // del asistente del valor de la hora; lo usa el control de capacidad
  pctCobrable:   65,         // parte del tiempo que se cobra (el resto: viajes, compras, redes)
};

/* Se activa al usar el selector Costos | Ventas, que conserva el borrador */
let cambiandoDeHerramienta = false;

/* ── Inicio ── */
document.addEventListener('DOMContentLoaded', () => {
  /* ?reset en la URL limpia el autosave (útil para usuarios con datos corruptos) */
  if (location.search.includes('reset')) {
    AppStorage.remove(AppStorage.KEYS.calculatorDraft);
    history.replaceState(null, '', location.pathname);
  }
  if (!cargarDesdeURL()) cargarAutosave();
  aplicarTextosTipo();
  sincronizarUIToggle();
  renderizarFilas();
  setModo(estado.modo);
  actualizar();
  sincronizarBarraActivo();
  /* Flush del autosave al salir de la página.
     Se usan tres eventos porque en iOS 'beforeunload' no es confiable:
     - beforeunload: desktop
     - pagehide: estándar recomendado (cubre iOS)
     - visibilitychange → hidden: captura el "ir al home" en mobile */
  const flushAutosave = () => {
    clearTimeout(autosaveTimer);
    AppStorage.saveCalculatorDraft(leerEstadoCompleto());
  };
  /* Los cambios de precio se reflejan en el calculo abierto sin alterar ventas historicas. */
  window.addEventListener('materials:changed', () => {
    resolverInsumosVinculados();
    renderizarFilas();
    actualizar();
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== AppStorage.KEYS.materials) return;
    resolverInsumosVinculados();
    renderizarFilas();
    actualizar();
  });
  window.addEventListener('pagehide', flushAutosave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAutosave();
  });
  /* Advertir al usuario si intenta recargar/cerrar con datos sin guardar como proyecto */
  /* Al pasar a Ventas con el selector no avisamos: el borrador queda guardado y vuelve al regresar */
  document.querySelectorAll('.suite-switch a, [data-cambia-herramienta]').forEach((link) => {
    link.addEventListener('click', () => { flushAutosave(); cambiandoDeHerramienta = true; });
  });
  window.addEventListener('beforeunload', (e) => {
    flushAutosave();
    if (hayDatosSinGuardar() && !cambiandoDeHerramienta) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
});

/* ── Navegación entre pasos ── */
function goTo(idx) {
  /* Sugerir que carguen costos antes de ir a Precio/Ventas, pero sin bloquear */
  if (idx === 2 || idx === 3) {
    const tienePrecios =
      estado.insumos.some(i => i.precio > 0) ||
      estado.servicios.some(s => s.precio > 0) ||
      (estado.tipo === 'servicio' && parseFloat(document.getElementById('valor-hora').value) > 0);
    if (!tienePrecios) {
      mostrarToast('Todavía no ingresaste ningún costo');
    }
  }
  document.querySelectorAll('.page').forEach((p, i) => p.classList.toggle('active', i === idx));
  document.querySelectorAll('.nav-tab').forEach((t, i) => {
    t.classList.toggle('active', i === idx);
    if (i === idx) t.classList.add('visitada');
  });
  if (idx === 4) renderizarProyectos();
}

function hayDatosSinGuardar() {
  const nombre = document.getElementById('nombre-producto').value.trim();
  const tieneData = nombre ||
    estado.insumos.some(i => i.nombre.trim() || i.precio > 0) ||
    estado.servicios.some(s => s.nombre.trim() || s.precio > 0) ||
    parseFloat(document.getElementById('valor-hora').value) > 0;
  return tieneData && !proyectoGuardadoEnSesion;
}

/* Activa o desactiva la sección de materiales con el toggle */
function toggleInsumos(activo) {
  estado.soloServicios = !activo;
  if (!activo) {
    estado.insumos = [];
  } else if (estado.insumos.length === 0) {
    estado.insumos = Array.from({ length: FILAS_INICIALES }, filaInsumoVacia);
  }
  sincronizarUIToggle();
  renderizarFilas();
  actualizar();
}

function sincronizarUIToggle() {
  const activo = !estado.soloServicios;
  const toggleEl = document.getElementById('toggle-insumos');
  if (toggleEl) toggleEl.checked = activo;
  document.getElementById('seccion-insumos').style.display    = activo ? '' : 'none';
  document.getElementById('solo-servicios-aviso').style.display = activo ? 'none' : '';
}

/* ══ INSUMOS Y SERVICIOS ══ */

function agregarInsumo() {
  if (estado.insumos.length >= MAX_FILAS) return;
  estado.insumos.push(filaInsumoVacia());
  renderizarFilas();
  actualizar();
}

function agregarServicio() {
  if (estado.servicios.length >= MAX_FILAS) return;
  estado.servicios.push({ nombre: '', horas: 1, precio: 0 });
  renderizarFilas();
  actualizar();
}

function eliminarInsumo(i) {
  estado.insumos.splice(i, 1);
  renderizarFilas();
  actualizar();
}

/* Cambia cómo se cobra un gasto. "hora" no se guarda para que la fila quede igual que antes */
function cambiarCobro(i, cobro) {
  if (!estado.servicios[i]) return;
  if (cobro === 'trabajo' || cobro === 'porcentaje') estado.servicios[i].cobro = cobro;
  else delete estado.servicios[i].cobro;
  renderizarFilas();
  actualizar();
}

function eliminarServicio(i) {
  estado.servicios.splice(i, 1);
  renderizarFilas();
  actualizar();
}

/* Genera las filas de materiales y servicios en el DOM */
function renderizarFilas() {
  const listaI = document.getElementById('lista-insumos');
  listaI.innerHTML = '';
  resolverInsumosVinculados();
  estado.insumos.forEach((ins, i) => {
    listaI.appendChild(IngredientRows.create(i));
  });
  actualizarBadge('limite-insumos', 'btn-agregar-insumo', estado.insumos.length);

  const listaS = document.getElementById('lista-servicios');
  listaS.innerHTML = '';
  const porTanda = estado.tipo === 'servicio' ? 'por trabajo' : 'por tanda';
  estado.servicios.forEach((srv, i) => {
    const cobro = AppCosting.tipoCobro(srv);
    const etiquetaPrecio = { hora: 'Precio por hora', trabajo: `Monto ${porTanda}`, porcentaje: 'Porcentaje del precio' }[cobro];
    const wrap = document.createElement('div');
    wrap.className = 'row-insumo-wrap';
    /* Un gasto puede ser por hora (horas × precio), un monto fijo por trabajo o un % del precio (comisiones) */
    wrap.innerHTML = `
      <div class="fila-servicio">
        <div class="row-insumo">
          <input type="text" aria-label="Nombre del servicio ${i + 1}" placeholder="${i === 0 ? 'Mano de obra' : 'Servicio'}" value="${escHtml(srv.nombre)}"
            oninput="estado.servicios[${i}].nombre=this.value;autosave()">
          <input type="number" aria-label="Horas del servicio ${i + 1}" min="0" step="any" value="${srv.horas}"
            ${cobro === 'hora' ? '' : 'class="sin-horas" tabindex="-1" aria-hidden="true"'}
            oninput="estado.servicios[${i}].horas=parseFloat(this.value)||0;actualizar()">
          <input type="number" aria-label="${etiquetaPrecio} del servicio ${i + 1}" min="0" ${cobro === 'porcentaje' ? 'max="90"' : ''} step="any" value="${srv.precio}"
            placeholder="${cobro === 'porcentaje' ? '%' : '$'}"
            oninput="estado.servicios[${i}].precio=parseFloat(this.value)||0;actualizar()">
        </div>
        <label class="cobro-linea">Se cobra
          <select aria-label="Cómo se cobra el servicio ${i + 1}" onchange="cambiarCobro(${i}, this.value)">
            <option value="hora" ${cobro === 'hora' ? 'selected' : ''}>por hora</option>
            <option value="trabajo" ${cobro === 'trabajo' ? 'selected' : ''}>${porTanda}</option>
            <option value="porcentaje" ${cobro === 'porcentaje' ? 'selected' : ''}>% del precio (comisión)</option>
          </select>
        </label>
      </div>
      <button class="btn-delete" onclick="eliminarServicio(${i})" aria-label="Eliminar servicio ${i + 1}">✕</button>`;
    listaS.appendChild(wrap);
  });
  actualizarBadge('limite-servicios', 'btn-agregar-servicio', estado.servicios.length);
}

/* Mantiene los insumos vinculados sincronizados con el precio vigente del catalogo. */
function resolverInsumosVinculados() {
  const materials = MaterialCatalog.getAll();
  estado.insumos = estado.insumos.map((insumo) => AppMaterials.resolveIngredient(insumo, materials));
}

function vincularMaterial(index, materialId) {
  const current = estado.insumos[index];
  if (!current) return;
  estado.insumos[index] = materialId
    ? AppMaterials.resolveIngredient({ ...current, materialId }, MaterialCatalog.getAll())
    : { ...current, materialId: null, unidad: '', materialNoEncontrado: false };
  renderizarFilas();
  actualizar();
}

/* Muestra cuántas filas quedan disponibles */
function actualizarBadge(badgeId, btnId, count) {
  const badge = document.getElementById(badgeId);
  const btn   = document.getElementById(btnId);
  const libre = MAX_FILAS - count;
  if (libre <= 0) {
    badge.textContent = 'Límite alcanzado (10)';
    badge.className = 'limite-badge lleno';
    btn.disabled = true;
  } else if (libre <= 3) {
    badge.textContent = `Podés agregar ${libre} más`;
    badge.className = 'limite-badge cerca';
    btn.disabled = false;
  } else {
    badge.textContent = '';
    badge.className = 'limite-badge';
    btn.disabled = false;
  }
}

/* ══ CÁLCULOS ══ */

function calcular() {
  resolverInsumosVinculados();
  /* El cálculo vive en shared/costing.js para que la lista de proyectos y el registro de ventas den lo mismo */
  return AppCosting.calculate(datosParaCalculo());
}

/* Cambia entre producto y servicio. Los datos cargados se conservan */
function setTipo(tipo) {
  estado.tipo = tipo === 'servicio' ? 'servicio' : 'producto';
  aplicarTextosTipo();
  renderizarFilas();
  actualizar();
}

/* Pone los textos y pasos que corresponden a producto o servicio.
   El texto de producto queda guardado la primera vez para poder volver. */
function aplicarTextosTipo() {
  const servicio = estado.tipo === 'servicio';
  document.querySelectorAll('[data-servicio]').forEach((el) => {
    if (el.dataset.producto === undefined) el.dataset.producto = el.innerHTML;
    el.innerHTML = servicio ? el.dataset.servicio : el.dataset.producto;
  });
  document.querySelectorAll('[data-servicio-placeholder]').forEach((el) => {
    if (el.dataset.productoPlaceholder === undefined) el.dataset.productoPlaceholder = el.placeholder;
    el.placeholder = servicio ? el.dataset.servicioPlaceholder : el.dataset.productoPlaceholder;
  });
  document.querySelectorAll('[data-solo-producto]').forEach((el) => { el.hidden = servicio; });
  document.querySelectorAll('[data-solo-servicio]').forEach((el) => { el.hidden = !servicio; });
  document.querySelectorAll('.tipo-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.tipo === estado.tipo));
  });
}

/* ══ ¿CUÁNTO VALE TU HORA? ══ */

/* Abre el asistente con los datos del proyecto o, si no hay, los últimos usados en este dispositivo */
function abrirValorHora() {
  const previos = AppStorage.readJson(AppStorage.KEYS.hourDefaults, {}) || {};
  const numero = (id) => parseFloat(document.getElementById(id).value) || 0;
  const elegir = (...valores) => valores.find((v) => v > 0) || '';
  document.getElementById('vh-sueldo').value = elegir(numero('meta-ingresos'), previos.sueldo);
  document.getElementById('vh-gastos').value = elegir(numero('gastos-mensuales'), previos.gastosFijos);
  document.getElementById('vh-horas').value  = elegir(estado.horasSemana, previos.horasSemana);
  document.getElementById('vh-pct').value    = estado.horasSemana > 0 ? estado.pctCobrable : (previos.pctCobrable || 65);
  actualizarValorHora();
  abrirModal('modal-valor-hora');
}

function leerValorHora() {
  const numero = (id) => Math.max(0, parseFloat(document.getElementById(id).value) || 0);
  return {
    sueldo:      numero('vh-sueldo'),
    gastosFijos: numero('vh-gastos'),
    horasSemana: numero('vh-horas'),
    pctCobrable: numero('vh-pct') || 65,
  };
}

/* Muestra el resultado mientras se completan los datos */
function actualizarValorHora() {
  const datos = leerValorHora();
  const valor = AppCosting.valorHora(datos);
  const horasMes = AppCosting.horasCobrablesMes(datos.horasSemana, datos.pctCobrable);
  document.getElementById('vh-pct-valor').textContent = `${datos.pctCobrable}%`;
  document.getElementById('vh-resultado').textContent = valor > 0 ? fmt(valor) : '-';
  document.getElementById('vh-detalle').textContent = valor > 0
    ? `Cobrás unas ${Math.round(horasMes)} horas por mes.`
    : 'Completá lo que querés ganar y tus horas por semana.';
  document.getElementById('vh-usar').disabled = !(valor > 0);
}

/* Pasa el resultado al cálculo: valor de la hora, gastos fijos y meta en Ventas */
function usarValorHora() {
  const datos = leerValorHora();
  const valor = AppCosting.valorHora(datos);
  if (!(valor > 0)) return;
  document.getElementById('valor-hora').value       = Math.round(valor);
  document.getElementById('gastos-mensuales').value = datos.gastosFijos || '';
  document.getElementById('meta-ingresos').value    = datos.sueldo || '';
  estado.horasSemana = datos.horasSemana;
  estado.pctCobrable = datos.pctCobrable;
  AppStorage.writeJson(AppStorage.KEYS.hourDefaults, datos);
  cerrarModal('modal-valor-hora');
  mostrarToast(`Tu hora: ${fmt(Math.round(valor))}`);
  actualizar();
}

/* ══ ¿TE ALCANZAN LAS HORAS? (solo servicios) ══ */

/* Guarda las horas por semana que se escriben en Ventas (las mismas que usa el asistente) */
function cambiarHorasSemana(valor) {
  estado.horasSemana = Math.max(0, parseFloat(valor) || 0);
  actualizar();
}

/* Compara los trabajos que pide el punto de equilibrio o la meta con los que entran en las horas del mes */
function actualizarCapacidad(c) {
  const input = document.getElementById('horas-semana');
  if (document.activeElement !== input) input.value = estado.horasSemana > 0 ? estado.horasSemana : '';
  document.getElementById('capacidad-pct').textContent = Math.round(estado.pctCobrable);
  const caja = document.getElementById('capacidad-resultado');
  caja.className = 'capacidad-resultado';

  if (!(estado.horasSemana > 0)) {
    caja.textContent = 'Anotá cuántas horas trabajás por semana y te decimos cuántos trabajos te entran en el mes.';
    return;
  }
  if (!(c.horasPorTrabajo > 0)) {
    caja.textContent = 'Cargá en el paso Tiempo cuántas horas lleva cada trabajo.';
    return;
  }
  const entran = c.capacidadMensual || 0;
  let texto = `Te entran hasta ${entran} trabajos por mes, en unas ${Math.round(c.horasMes)} horas que cobrás.`;
  if (c.trabajosNecesarios !== null && c.trabajosNecesarios > 0) {
    const para = c.unidadesMeta !== null ? 'llegar a tu meta' : 'cubrir tus gastos fijos';
    texto += ` Para ${para} necesitás ${c.trabajosNecesarios}.`;
    if (c.trabajosNecesarios > entran) {
      caja.classList.add('falta');
      texto += ` No te alcanzan las horas: te faltan ${c.trabajosNecesarios - entran}. Podés subir el precio, bajar la meta o sumar horas.`;
    } else {
      caja.classList.add('alcanza');
      texto += ' Te alcanzan.';
    }
  }
  caja.textContent = texto;
}

/* ══ EVENTOS Y PAQUETES (solo servicios) ══ */

/* Materiales por persona: muestra el campo de personas y la tabla de precios para otras cantidades */
function actualizarPorPersona(c) {
  const activo = estado.tipo === 'servicio' && document.getElementById('por-persona').checked;
  document.getElementById('personas-campo').hidden = !activo;
  const nota = document.getElementById('por-persona-nota');
  nota.hidden = !activo;
  const personas = Math.max(1, parseInt(document.getElementById('personas').value, 10) || 1);
  if (activo) nota.textContent = `Cargá los materiales para una persona: el total ya está multiplicado por ${personas}.`;
  const card = document.getElementById('tabla-personas-card');
  card.hidden = !(activo && c.tablaPersonas);
  if (card.hidden) return;
  document.getElementById('tabla-personas').innerHTML =
    '<thead><tr><th>Personas</th><th>Precio total</th><th>Por persona</th></tr></thead><tbody>' +
    c.tablaPersonas.map((fila) => `<tr${fila.actual ? ' class="fila-actual"' : ''}>
      <td>${fila.personas}</td><td>${fmt(fila.precio)}</td><td>${fmt(fila.porPersona)}</td></tr>`).join('') + '</tbody>';
}

/* Paquete: precio total con descuento y lo que deja cada sesión */
function actualizarPaquete(c) {
  const caja = document.getElementById('paquete-resultado');
  caja.className = 'capacidad-resultado';
  const p = c.paquete;
  if (!p) {
    caja.textContent = 'Anotá cuántas sesiones tiene el paquete (2 o más) y el descuento que querés hacer.';
    return;
  }
  let texto = `Paquete de ${p.sesiones} sesiones: ${fmt(p.total)} (${fmt(p.porSesion)} cada una). Tu cliente ahorra ${fmt(p.ahorro)}.`;
  if (p.pierde) {
    caja.classList.add('falta');
    texto += ` Con este descuento perdés ${fmt(-p.gananciaSesion)} por sesión: no cubre tus costos.`;
  } else {
    caja.classList.add('alcanza');
    texto += ` Te quedan ${fmt(p.gananciaSesion)} de ganancia por sesión.`;
  }
  caja.textContent = texto;
}

/* Palabras que cambian en textos armados desde el código */
function palabrasTipo() {
  return estado.tipo === 'servicio'
    ? { que: 'Servicio', una: 'trabajo', varias: 'trabajos', resto: 'Tiempo y otros gastos' }
    : { que: 'Producto', una: 'unidad', varias: 'unidades', resto: 'Tiempo y servicios' };
}

/* Arma los datos del cálculo con el estado y los campos de la pantalla, sin tocar el estado */
function datosParaCalculo() {
  const valor = (id) => document.getElementById(id)?.value;
  return {
    tipo:            estado.tipo,
    tiempo:          { horas: valor('horas-trabajo'), valorHora: valor('valor-hora') },
    traslado:        leerTraslado(),
    porPersona:      document.getElementById('por-persona').checked,
    personas:        valor('personas'),
    paquete:         leerPaquete(),
    horasSemana:     estado.horasSemana,
    pctCobrable:     estado.pctCobrable,
    unidades:        valor('unidades'),
    insumos:         estado.insumos,
    servicios:       estado.servicios,
    margen:          estado.margen,
    modo:            estado.modo,
    precioManual:    valor('precio-manual'),
    gastosMensuales: valor('gastos-mensuales'),
    diasLaborales:   valor('dias-laborales') || 24,
    metaIngresos:    valor('meta-ingresos'),
  };
}

/* Actualiza todos los elementos de la UI y dispara autosave */
function actualizar() {
  const c = calcular();

  document.getElementById('total-insumos').textContent             = fmt(c.totalInsumos);
  document.getElementById('total-servicios').textContent           = fmt(c.totalServicios);
  document.getElementById('total-tiempo').textContent              = fmt(c.totalTiempo);
  document.getElementById('total-traslado').textContent            = fmt(c.totalTraslado);
  document.getElementById('traslado-campos').hidden = !document.getElementById('traslado-activo').checked;
  document.getElementById('costo-unitario-display').textContent    = fmt(c.costoUnitario);
  document.getElementById('ganancia-unitaria-display').textContent = fmt(c.gananciaNeta);
  document.getElementById('margen-pct').textContent                = `${Math.round(c.margenReal)}%`;
  { const mi = document.getElementById('margen-input'); if (mi && document.activeElement !== mi) mi.value = Math.round(c.margenReal); }
  document.getElementById('precio-venta-display').textContent      = fmt(c.precioVenta);

  /* Precio con IVA debajo del precio principal */
  document.getElementById('precio-con-iva').textContent =
    estado.ivaActivo ? `Con IVA (21%): ${fmt(c.precioConIva)}` : '';

  renderizarTabla(c.costoUnitario, c.margenReal);

  /* Panel de precio inverso */
  if (estado.modo === 'precio') {
    const precioManual = parseFloat(document.getElementById('precio-manual').value) || 0;
    const res    = document.getElementById('resultado-inverso');
    const alerta = document.getElementById('alerta-precio');
    if (precioManual > 0) {
      res.style.display = 'block';
      document.getElementById('margen-calculado').textContent   = `${Math.round(c.margenReal)}%`;
      document.getElementById('ganancia-calculada').textContent = fmt(c.gananciaNeta);
      if (c.gananciaNeta < 0) {
        alerta.style.display = 'block';
        alerta.textContent = '⚠️ Ese precio no cubre tus costos. Estás perdiendo dinero por cada unidad.';
      } else if (c.margenReal < 20) {
        alerta.style.display = 'block';
        alerta.textContent = `⚠️ El margen de ${Math.round(c.margenReal)}% es muy bajo. Se recomienda al menos 30%.`;
      } else {
        alerta.style.display = 'none';
      }
    } else {
      res.style.display = 'none';
    }
  }

  /* Punto de equilibrio */
  document.getElementById('ventas-mensuales').textContent = c.ventasMensuales !== null ? c.ventasMensuales : '-';
  document.getElementById('ventas-diarias').textContent   = c.ventasDiarias   !== null ? c.ventasDiarias   : '-';

  /* Meta de ingresos */
  const metaBox = document.getElementById('resultado-meta');
  if (c.unidadesMeta !== null && c.metaIngresos > 0) {
    metaBox.style.display = 'block';
    document.getElementById('meta-unidades').textContent    = c.unidadesMeta;
    document.getElementById('meta-unidades-dia').textContent = Math.ceil(c.unidadesMeta / c.diasLaborales);
  } else {
    metaBox.style.display = 'none';
  }

  actualizarCapacidad(c);
  actualizarPorPersona(c);
  actualizarPaquete(c);

  /* Habilitar PDF solo cuando hay datos cargados */
  const hayDatos = estado.insumos.length > 0 || estado.servicios.length > 0;
  document.getElementById('btn-pdf').disabled = !hayDatos;
  const btnPres = document.getElementById('btn-presupuesto');
  if (btnPres) btnPres.disabled = !(c.precioVenta > 0);

  /* Título de la pestaña del navegador */
  const nombre = document.getElementById('nombre-producto').value;
  document.title = nombre ? `${nombre} — Calculadora de Costos` : 'Calculadora de Costos';

  actualizarProgresoTabs(c);
  renderizarResumen(c);
  autosave();
}

/* Checkmarks en tabs según si cada paso tiene datos */
function actualizarProgresoTabs(c) {
  const tabs = document.querySelectorAll('.nav-tab');
  tabs[0].classList.toggle('con-datos', estado.soloServicios ||
    estado.insumos.some(i => i.nombre.trim() || i.precio > 0));
  tabs[1].classList.toggle('con-datos', c.totalTiempo > 0 ||
    estado.servicios.some(s => s.nombre.trim() || s.precio > 0));
  tabs[2].classList.toggle('con-datos', c.precioVenta > 0);
  tabs[3].classList.toggle('con-datos', c.gastosMensuales > 0);
}

/* Tabla comparativa — incluye el margen exacto si no está en los valores base */
function renderizarTabla(costoUnitario, margenActual) {
  let margenes = [10, 25, 50, 75, 100, 150, 200];
  const mr = Math.round(margenActual);
  if (!margenes.includes(mr) && mr >= 5) {
    margenes.push(mr);
    margenes.sort((a, b) => a - b);
  }
  const filas = margenes.map(m => {
    const precio   = costoUnitario * (1 + m / 100);
    const ganancia = precio - costoUnitario;
    const activo   = Math.abs(m - margenActual) < 2;
    return `<tr class="${activo ? 'highlight' : ''}">
      <td>${m}%</td><td>${fmt(precio)}</td><td>${fmt(ganancia)}</td>
    </tr>`;
  });
  document.getElementById('tabla-margenes').innerHTML = `
    <thead><tr><th>Margen</th><th>Precio de venta</th><th>Ganancia</th></tr></thead>
    <tbody>${filas.join('')}</tbody>`;
}

function renderizarResumen(c) {
  const t = palabrasTipo();
  const nombre = document.getElementById('nombre-producto').value || `tu ${t.que.toLowerCase()}`;
  const lineas = [
    `${t.que}: <strong>${escHtml(nombre)}</strong>`,
    `Costo por ${t.una}: <strong>${fmt(c.costoUnitario)}</strong>`,
    `Precio de venta: <strong>${fmt(c.precioVenta)}</strong>`,
    `Margen de ganancia: <strong>${Math.round(c.margenReal)}%</strong>`,
    `Ganancia neta por ${t.una}: <strong>${fmt(c.gananciaNeta)}</strong>`,
  ];
  if (c.gastosMensuales > 0 && c.ventasMensuales !== null) {
    lineas.push(`Punto de equilibrio: <strong>${c.ventasMensuales} ${t.varias}/mes</strong> (${c.ventasDiarias} por día)`);
  }
  document.getElementById('resumen-contenido').innerHTML = lineas.join('<br>');

  /* Desglose visual de la composición del costo y del precio */
  const desglose = document.getElementById('desglose-costos');
  if (c.precioVenta > 0) {
    const pctCosto    = Math.round(c.costoUnitario / c.precioVenta * 100);
    const pctGanancia = 100 - pctCosto;
    const barCosto    = c.costoUnitario > 0 ? `
      <div class="desglose-titulo" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--borde);">Composición del costo</div>
      <div class="desglose-barra">
        <div class="desglose-seg mat" style="width:${c.pctInsumos}%"></div>
        <div class="desglose-seg srv" style="width:${c.pctServicios}%"></div>
      </div>
      <div class="desglose-leyenda">
        <span class="desglose-dot mat"></span> Materiales: <strong>${c.pctInsumos}%</strong>
        &nbsp;&nbsp;
        <span class="desglose-dot srv"></span> ${t.resto}: <strong>${c.pctServicios}%</strong>
      </div>` : '';
    desglose.style.display = 'block';
    desglose.innerHTML = `
      <div class="desglose-titulo">Composición del precio de venta</div>
      <div class="desglose-barra">
        <div class="desglose-seg costo"    style="width:${pctCosto}%"></div>
        <div class="desglose-seg ganancia" style="width:${pctGanancia}%"></div>
      </div>
      <div class="desglose-leyenda">
        <span class="desglose-dot costo"></span> Costo: <strong>${pctCosto}%</strong>
        &nbsp;&nbsp;
        <span class="desglose-dot ganancia"></span> Ganancia: <strong>${pctGanancia}%</strong>
      </div>
      ${barCosto}`;
  } else {
    desglose.style.display = 'none';
  }
}

/* ══ IVA ══ */

function toggleIva() {
  estado.ivaActivo = document.getElementById('iva-toggle').checked;
  actualizar();
}

/* ══ MODO PRECIO / SLIDER ══ */

function setModo(modo) {
  estado.modo = modo;
  document.getElementById('btn-modo-slider').classList.toggle('active', modo === 'slider');
  document.getElementById('btn-modo-precio').classList.toggle('active', modo === 'precio');
  document.getElementById('modo-slider-panel').style.display = modo === 'slider' ? 'block' : 'none';
  document.getElementById('modo-precio-panel').style.display = modo === 'precio' ? 'block' : 'none';
  actualizar();
}

function actualizarMargen(val) {
  estado.margen = parseInt(val);
  actualizar();
}

function actualizarMargenManual(val) {
  const v = Math.max(10, Math.min(200, parseInt(val) || 10));
  estado.margen = v;
  document.getElementById('margen-slider').value = v;
  actualizar();
}

function actualizarPrecioManual() {
  actualizar();
}

/* ══ FORMATEO — siempre ARS ══ */

const fmt = AppFormat.currencyARS;

/* ══ PERSISTENCIA ══ */

/* Lee los valores actuales del DOM y los vuelca a estado.insumos / estado.servicios.
   Garantiza que cualquier valor escrito pero cuyo oninput no haya disparado quede guardado. */
function sincronizarEstadoDesdeDOM() {
  document.querySelectorAll('#lista-insumos .row-insumo-wrap').forEach((wrap, i) => {
    if (!estado.insumos[i]) return;
    wrap.sync?.();
  });
  document.querySelectorAll('#lista-servicios .row-insumo-wrap').forEach((wrap, i) => {
    if (!estado.servicios[i]) return;
    const [nombreI, horasI, precioI] = wrap.querySelectorAll('input');
    if (nombreI)  estado.servicios[i].nombre  = nombreI.value;
    if (horasI)   estado.servicios[i].horas   = parseFloat(horasI.value)  || 0;
    if (precioI)  estado.servicios[i].precio  = parseFloat(precioI.value) || 0;
  });
}

function leerEstadoCompleto() {
  sincronizarEstadoDesdeDOM();
  resolverInsumosVinculados();
  return {
    _schema:         AUTOSAVE_SCHEMA,
    nombreProducto:  document.getElementById('nombre-producto').value,
    unidades:        parseFloat(document.getElementById('unidades').value) || 1,
    insumos:         estado.insumos,
    servicios:       estado.servicios,
    margen:          estado.margen,
    modo:            estado.modo,
    soloServicios:   estado.soloServicios,
    ivaActivo:       estado.ivaActivo,
    precioManual:    parseFloat(document.getElementById('precio-manual').value) || 0,
    gastosMensuales: parseFloat(document.getElementById('gastos-mensuales').value) || 0,
    diasLaborales:   parseFloat(document.getElementById('dias-laborales').value) || 24,
    metaIngresos:    parseFloat(document.getElementById('meta-ingresos').value) || 0,
    tipo:            estado.tipo,
    horasSemana:     estado.horasSemana,
    pctCobrable:     estado.pctCobrable,
    tiempo: {
      horas:     parseFloat(document.getElementById('horas-trabajo').value) || 0,
      valorHora: parseFloat(document.getElementById('valor-hora').value) || 0,
    },
    traslado:        leerTraslado(),
    porPersona:      document.getElementById('por-persona').checked,
    personas:        Math.max(1, parseInt(document.getElementById('personas').value, 10) || 1),
    paquete:         leerPaquete(),
  };
}

/* Paquete de sesiones con descuento (solo servicios) */
function leerPaquete() {
  return {
    sesiones:  parseInt(document.getElementById('paquete-sesiones').value, 10) || 0,
    descuento: parseFloat(document.getElementById('paquete-descuento').value) || 0,
  };
}

/* Traslado a domicilio: se guarda aunque esté apagado para no perder lo cargado */
function leerTraslado() {
  return {
    activo: document.getElementById('traslado-activo').checked,
    costo:  parseFloat(document.getElementById('traslado-costo').value) || 0,
    horas:  parseFloat(document.getElementById('traslado-horas').value) || 0,
  };
}

function aplicarEstado(datos) {
  document.getElementById('nombre-producto').value  = datos.nombreProducto || '';
  document.getElementById('unidades').value         = datos.unidades || 1;
  document.getElementById('gastos-mensuales').value = datos.gastosMensuales || '';
  document.getElementById('dias-laborales').value   = datos.diasLaborales || 24;
  document.getElementById('precio-manual').value    = datos.precioManual || '';
  document.getElementById('margen-slider').value    = datos.margen || 50;
  { const mi = document.getElementById('margen-input'); if (mi) mi.value = datos.margen || 50; }
  document.getElementById('meta-ingresos').value    = datos.metaIngresos || '';
  const ivaEl = document.getElementById('iva-toggle');
  if (ivaEl) ivaEl.checked = datos.ivaActivo || false;
  /* Siempre mostrar al menos FILAS_INICIALES filas; completa con vacías si hacen falta */
  const padRows = (arr, factory) => {
    const rows = arr ? [...arr] : [];
    while (rows.length < FILAS_INICIALES) rows.push(factory());
    return rows;
  };
  estado.soloServicios = datos.soloServicios || false;
  estado.insumos   = estado.soloServicios ? [] : padRows(datos.insumos, filaInsumoVacia);
  estado.servicios = padRows(datos.servicios, filaServicioVacia);
  estado.margen    = datos.margen  || 50;
  estado.modo      = datos.modo    || 'slider';
  estado.ivaActivo = datos.ivaActivo || false;
  /* Datos que agregó la versión para servicios; los proyectos viejos no los tienen */
  estado.tipo = datos.tipo === 'servicio' ? 'servicio' : 'producto';
  estado.horasSemana = Math.max(0, Number(datos.horasSemana) || 0);
  estado.pctCobrable = Number(datos.pctCobrable) || 65;
  const tiempo = datos.tiempo || {};
  document.getElementById('horas-trabajo').value = tiempo.horas || '';
  document.getElementById('valor-hora').value    = tiempo.valorHora || '';
  const traslado = datos.traslado || {};
  document.getElementById('traslado-activo').checked = !!traslado.activo;
  document.getElementById('traslado-costo').value    = traslado.costo || '';
  document.getElementById('traslado-horas').value    = traslado.horas || '';
  document.getElementById('por-persona').checked = !!datos.porPersona;
  document.getElementById('personas').value      = datos.personas || 1;
  const paquete = datos.paquete || {};
  document.getElementById('paquete-sesiones').value  = paquete.sesiones || '';
  document.getElementById('paquete-descuento').value = paquete.descuento || '';
  aplicarTextosTipo();
  /* Sincronizar el toggle visual con el estado cargado */
  sincronizarUIToggle();
}

let autosaveTimer;
function autosave() {
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    if (AppStorage.saveCalculatorDraft(leerEstadoCompleto())) mostrarIndicadorAutosave();
  }, 500);
}

function mostrarIndicadorAutosave() {
  const el = document.getElementById('autosave-indicator');
  el.textContent = '✓ Guardado';
  el.style.opacity = '1';
  setTimeout(() => { el.style.opacity = '0'; }, 1500);
}

function cargarAutosave() {
  const datos = AppStorage.getCalculatorDraft();
  if (!datos) return;
  if ((datos._schema || 0) < AUTOSAVE_SCHEMA) {
    AppStorage.remove(AppStorage.KEYS.calculatorDraft);
    return;
  }
  aplicarEstado(datos);
}

/* ══ COMPARTIR POR URL ══ */

function compartirPorLink() {
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(leerEstadoCompleto()))));
  document.getElementById('share-url-text').textContent =
    `${location.origin}${location.pathname}?d=${encoded}`;
  abrirModal('modal-compartir');
}

function copiarLink() {
  navigator.clipboard.writeText(document.getElementById('share-url-text').textContent)
    .then(() => mostrarToast('¡Link copiado!'));
}

function cargarDesdeURL() {
  const d = new URLSearchParams(location.search).get('d');
  if (!d) return false;
  try {
    aplicarEstado(JSON.parse(decodeURIComponent(escape(atob(d)))));
    history.replaceState(null, '', location.pathname);
    return true;
  } catch (_) { return false; }
}

/* ══ PROYECTOS ══ */















/* ══ VACIAR POR SECCIÓN ══ */

/* Doble confirmación inline: primer clic avisa, segundo clic dentro de 2.5s ejecuta. */




















/* ══ EXPORT / IMPORT ══ */





/* ══ PDF ══ */



/* ══ MODALES ══ */

function abrirModal(id)  { document.getElementById(id).classList.add('open'); }
function cerrarModal(id) { document.getElementById(id).classList.remove('open'); }

/* ══ TOAST ══ */

let toastTimer;
function mostrarToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

const escHtml = AppFormat.escapeHTML;

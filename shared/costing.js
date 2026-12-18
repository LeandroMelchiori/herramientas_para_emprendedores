/* ============================================================
   shared/costing.js - Reglas de costos y precios compartidas.
   La calculadora, la lista de proyectos y el registro de ventas
   usan este mismo criterio para que un proyecto tenga un solo costo.
   ============================================================ */

(function initCosting(global) {
  'use strict';

  /* Semanas promedio por mes: 52 semanas / 12 meses */
  const SEMANAS_POR_MES = 52 / 12;
  /* Tope de comisiones: evita precios infinitos si alguien carga 100 % */
  const COMISION_MAXIMA = 0.9;
  const PERSONAS_TABLA = [20, 50, 100];

  const num = (value, fallback = 0) => {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const positivo = (value, fallback = 0) => Math.max(0, num(value, fallback));

  /* Una fila de gastos puede cobrarse por hora, por trabajo o como % del precio. */
  function tipoCobro(fila) {
    return fila && (fila.cobro === 'trabajo' || fila.cobro === 'porcentaje') ? fila.cobro : 'hora';
  }

  function costoFila(fila) {
    const cobro = tipoCobro(fila);
    if (cobro === 'trabajo') return positivo(fila.precio);
    if (cobro === 'porcentaje') return 0;
    return positivo(fila.horas) * positivo(fila.precio);
  }

  /* Valor de la hora: lo que querés ganar más tus gastos fijos, repartido en las horas que cobrás. */
  function valorHora({ sueldo = 0, gastosFijos = 0, horasSemana = 0, pctCobrable = 65 } = {}) {
    const horas = horasCobrablesMes(horasSemana, pctCobrable);
    if (horas <= 0) return 0;
    return (positivo(sueldo) + positivo(gastosFijos)) / horas;
  }

  function horasCobrablesMes(horasSemana, pctCobrable = 65) {
    const pct = Math.min(100, positivo(pctCobrable, 65));
    return positivo(horasSemana) * SEMANAS_POR_MES * pct / 100;
  }

  /* Precio que deja el margen elegido después de pagar la comisión del cobro. */
  function precioConMargen(costoBase, margen, comision) {
    return costoBase * (1 + margen / 100) / (1 - comision);
  }

  /* Normaliza los datos de un proyecto (actual, antiguo o de demostración). */
  function normalizar(datos = {}, materials) {
    const resolver = global.AppMaterials && Array.isArray(materials)
      ? (item) => global.AppMaterials.resolveIngredient(item, materials)
      : (item) => item;
    const tipo = datos.tipo === 'servicio' ? 'servicio' : 'producto';
    const tiempo = datos.tiempo || {};
    const traslado = datos.traslado || {};
    const paquete = datos.paquete || {};
    return {
      tipo,
      unidades: tipo === 'servicio' ? 1 : Math.max(1, num(datos.unidades, 1)),
      insumos: (Array.isArray(datos.insumos) ? datos.insumos : []).map(resolver),
      servicios: Array.isArray(datos.servicios) ? datos.servicios : [],
      tiempo: { horas: positivo(tiempo.horas), valorHora: positivo(tiempo.valorHora) },
      traslado: {
        activo: tipo === 'servicio' && !!traslado.activo,
        costo: positivo(traslado.costo),
        horas: positivo(traslado.horas),
      },
      porPersona: tipo === 'servicio' && !!datos.porPersona,
      personas: Math.max(1, Math.round(num(datos.personas, 1))),
      margen: num(datos.margen, 50),
      modo: datos.modo === 'precio' ? 'precio' : 'slider',
      precioManual: positivo(datos.precioManual),
      gastosMensuales: positivo(datos.gastosMensuales),
      diasLaborales: Math.max(1, num(datos.diasLaborales, 24)),
      metaIngresos: positivo(datos.metaIngresos),
      horasSemana: positivo(datos.horasSemana),
      pctCobrable: Math.min(100, positivo(datos.pctCobrable, 65)) || 65,
      paquete: { sesiones: Math.max(0, Math.round(num(paquete.sesiones))), descuento: Math.min(90, positivo(paquete.descuento)) },
    };
  }

  /* Costo de un trabajo o tanda, separado por origen. Personas solo cambia los insumos en eventos. */
  function partesDelCosto(d, personas) {
    const insumosLote = d.insumos.reduce((s, i) => s + num(i.cantidad) * num(i.precio), 0);
    const totalInsumos = d.porPersona ? insumosLote * personas : insumosLote;
    const totalServicios = d.servicios.reduce((s, fila) => s + costoFila(fila), 0);
    const esServicio = d.tipo === 'servicio';
    const totalTiempo = esServicio ? d.tiempo.horas * d.tiempo.valorHora : 0;
    const valorHoraViaje = d.tiempo.valorHora;
    const totalTraslado = d.traslado.activo ? d.traslado.costo + d.traslado.horas * valorHoraViaje : 0;
    const comision = Math.min(COMISION_MAXIMA, d.servicios
      .filter((fila) => tipoCobro(fila) === 'porcentaje')
      .reduce((s, fila) => s + positivo(fila.precio) / 100, 0));
    return { insumosLote, totalInsumos, totalServicios, totalTiempo, totalTraslado, comision };
  }

  function calculate(datos = {}, materials) {
    const d = normalizar(datos, materials);
    const p = partesDelCosto(d, d.personas);
    const esServicio = d.tipo === 'servicio';
    const unidades = d.unidades;

    /* Costo antes de la comisión: lo que gastás para hacer una unidad o un trabajo */
    const costoUnitario = (p.totalInsumos + p.totalServicios + p.totalTiempo + p.totalTraslado) / unidades;
    const precioVenta = d.modo === 'precio'
      ? d.precioManual
      : precioConMargen(costoUnitario, d.margen, p.comision);
    const comisionMonto = precioVenta * p.comision;
    const costoTotal = costoUnitario + comisionMonto;
    const gananciaNeta = precioVenta - costoTotal;
    /* El margen se mide sobre el costo antes de la comisión, igual que el deslizador */
    const margenReal = d.modo === 'slider'
      ? d.margen
      : (costoUnitario > 0 ? (gananciaNeta / costoUnitario) * 100 : 0);

    /* En servicios tu tiempo no se descuenta como costo: el equilibrio es no perder plata
       y la meta es lo que querés llevarte, que ya incluye lo que cobrás por tu hora */
    const aporte = esServicio ? precioVenta - (costoTotal - p.totalTiempo / unidades) : gananciaNeta;
    const ventasMensuales = aporte > 0 ? Math.ceil(d.gastosMensuales / aporte) : null;
    const ventasDiarias = ventasMensuales === null ? null : Math.ceil(ventasMensuales / d.diasLaborales);
    const unidadesMeta = (aporte > 0 && d.metaIngresos > 0)
      ? Math.ceil((d.gastosMensuales + d.metaIngresos) / aporte)
      : null;

    /* Capacidad: cuántos trabajos entran en las horas que cobrás por mes */
    const horasMes = horasCobrablesMes(d.horasSemana, d.pctCobrable);
    const horasPorTrabajo = esServicio ? d.tiempo.horas + (d.traslado.activo ? d.traslado.horas : 0) : 0;
    const capacidadMensual = esServicio && horasMes > 0 && horasPorTrabajo > 0
      ? Math.floor(horasMes / horasPorTrabajo)
      : null;
    const trabajosNecesarios = unidadesMeta !== null ? unidadesMeta : ventasMensuales;

    const batchSinComision = p.totalInsumos + p.totalServicios + p.totalTiempo + p.totalTraslado;
    const pctInsumos = batchSinComision > 0 ? Math.round((p.totalInsumos / batchSinComision) * 100) : 0;

    return {
      tipo: d.tipo,
      unidades,
      totalInsumos: p.totalInsumos,
      totalServicios: p.totalServicios,
      totalTiempo: p.totalTiempo,
      totalTraslado: p.totalTraslado,
      comision: p.comision,
      comisionMonto,
      costoUnitario,
      costoTotal,
      precioVenta,
      precioConIva: precioVenta * 1.21,
      margenReal,
      gananciaNeta,
      gastosMensuales: d.gastosMensuales,
      diasLaborales: d.diasLaborales,
      metaIngresos: d.metaIngresos,
      ventasMensuales,
      ventasDiarias,
      unidadesMeta,
      horasMes,
      horasPorTrabajo,
      capacidadMensual,
      trabajosNecesarios,
      pctInsumos,
      pctServicios: batchSinComision > 0 ? 100 - pctInsumos : 0,
      paquete: calcularPaquete(d, precioVenta, costoUnitario, p.comision),
      tablaPersonas: d.porPersona ? tablaPorPersona(d) : null,
    };
  }

  /* Paquete de sesiones: precio con descuento y lo que deja cada sesión. */
  function calcularPaquete(d, precio, costoUnitario, comision) {
    const { sesiones, descuento } = d.paquete;
    if (sesiones < 2 || precio <= 0) return null;
    const porSesion = precio * (1 - descuento / 100);
    const gananciaSesion = porSesion * (1 - comision) - costoUnitario;
    return {
      sesiones,
      descuento,
      total: porSesion * sesiones,
      porSesion,
      gananciaSesion,
      ahorro: (precio - porSesion) * sesiones,
      pierde: gananciaSesion < 0,
    };
  }

  /* Eventos: precio para distintas cantidades de personas con el mismo margen. */
  function tablaPorPersona(d) {
    const cantidades = [...new Set([d.personas, ...PERSONAS_TABLA])].sort((a, b) => a - b);
    return cantidades.map((personas) => {
      const p = partesDelCosto(d, personas);
      const costo = p.totalInsumos + p.totalServicios + p.totalTiempo + p.totalTraslado;
      const precio = precioConMargen(costo, d.margen, p.comision);
      return { personas, costo, precio, porPersona: precio / personas, actual: personas === d.personas };
    });
  }

  /* Normaliza proyectos guardados ({ datos }) y archivos de demostración planos. */
  function fromProject(project = {}, materials) {
    const datos = project.datos || project;
    /* Un proyecto guardado con "precio a mano" pero sin precio usa el margen, como siempre hizo la lista */
    if (datos.modo === 'precio' && !(num(datos.precioManual) > 0)) {
      return calculate({ ...datos, modo: 'slider' }, materials);
    }
    return calculate(datos, materials);
  }

  global.AppCosting = Object.freeze({
    SEMANAS_POR_MES,
    calculate,
    fromProject,
    valorHora,
    horasCobrablesMes,
    tipoCobro,
  });
})(window);

/* Insumos y precios: lista simple de lo que se compra, con nombre y precio.
   Usa la misma clave de siempre (calculadora_materiales) y no borra datos viejos:
   marca, presentación e historial quedan guardados aunque acá no se pidan. */
(function initInsumos(global) {
  'use strict';

  const UNIDAD_TEXTO = { u: 'unidad', kg: 'kg', g: 'g', l: 'litro', ml: 'ml', m: 'metro', cm: 'cm' };
  let editandoId = null;
  let nombreOriginal = '';
  let busqueda = '';
  let toastTimer = null;

  const $ = (id) => document.getElementById(id);
  const todos = () => AppStorage.getMaterials();
  const nombreVisible = (item) => item.marca ? `${item.nombre} - ${item.marca}` : item.nombre;
  const unidadTexto = (item) => UNIDAD_TEXTO[item.unidadUso] || item.unidadUso || 'unidad';

  function mostrarToast(texto) {
    const el = $('toast');
    el.textContent = texto;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  function mostrarError(texto) {
    $('insumo-error').textContent = texto;
    $('insumo-error').hidden = !texto;
  }

  /* Cálculos guardados (y el que está a medias) que usan este insumo */
  function usos(id) {
    const proyectos = AppStorage.getProjects().filter((p) => (p.datos || p).insumos?.some((i) => i.materialId === id)).length;
    const borrador = AppStorage.getCalculatorDraft()?.insumos?.some((i) => i.materialId === id) ? 1 : 0;
    return { proyectos, total: proyectos + borrador };
  }

  function render() {
    const lista = $('lista-insumos-precios');
    const q = AppMaterials.textKey(busqueda);
    const items = todos().filter((item) => !q || AppMaterials.textKey(nombreVisible(item)).includes(q));
    if (!items.length) {
      lista.innerHTML = `<p class="insumo-vacio">${busqueda ? 'No hay insumos con ese nombre.' : 'Todavía no anotaste insumos. Agregá el primero arriba.'}</p>`;
      return;
    }
    lista.innerHTML = items.map((item) => {
      const { proyectos, total } = usos(item.id);
      const id = AppFormat.escapeHTML(item.id);
      const uso = proyectos ? ` · ${proyectos === 1 ? 'lo usa 1 cálculo guardado' : `lo usan ${proyectos} cálculos guardados`}` : '';
      return `<article class="insumo-item">
        <div>
          <strong>${AppFormat.escapeHTML(nombreVisible(item))}</strong>
          <small><span class="insumo-precio">${AppFormat.currencyARS(item.costoUnidad)}</span> por ${AppFormat.escapeHTML(unidadTexto(item))}${uso}</small>
        </div>
        <div class="insumo-botones">
          <button type="button" data-accion="editar" data-id="${id}">Editar</button>
          ${total ? '' : `<button type="button" class="peligro" data-accion="borrar" data-id="${id}">Borrar</button>`}
        </div>
      </article>`;
    }).join('');
  }

  function limpiarFormulario() {
    editandoId = null;
    nombreOriginal = '';
    $('form-insumo').reset();
    $('insumo-unidad').disabled = false;
    $('insumo-unidad').title = '';
    $('insumo-form-titulo').textContent = 'Agregar insumo';
    $('btn-cancelar-insumo').hidden = true;
    mostrarError('');
  }

  function editar(id) {
    const item = todos().find((m) => m.id === id);
    if (!item) return;
    editandoId = id;
    nombreOriginal = nombreVisible(item);
    $('insumo-nombre').value = nombreOriginal;
    $('insumo-precio').value = item.costoUnidad;
    const unidad = $('insumo-unidad');
    if (![...unidad.options].some((o) => o.value === item.unidadUso)) unidad.add(new Option(item.unidadUso, item.unidadUso));
    unidad.value = item.unidadUso;
    /* Si un cálculo ya lo usa, cambiar la unidad cambiaría lo que significan sus cantidades */
    const enUso = usos(id).total > 0;
    unidad.disabled = enUso;
    unidad.title = enUso ? 'No se puede cambiar porque un cálculo usa este insumo con esta unidad' : '';
    $('insumo-form-titulo').textContent = 'Editar insumo';
    $('btn-cancelar-insumo').hidden = false;
    mostrarError('');
    $('insumo-nombre').focus();
  }

  function guardar(event) {
    event.preventDefault();
    const items = todos();
    const anterior = items.find((m) => m.id === editandoId);
    const nombre = $('insumo-nombre').value.trim();
    const precio = parseFloat($('insumo-precio').value);
    if (!nombre || !(precio > 0)) return mostrarError('Completá el nombre y un precio mayor a cero.');

    const ahora = new Date().toISOString();
    /* Se parte del insumo guardado para no perder ningún dato que ya tenía */
    const crudo = {
      ...(anterior || { categoria: 'Otros', marca: '' }),
      id: anterior?.id,
      calculoDirecto: true,
      costoDirecto: precio,
      unidadUso: anterior && $('insumo-unidad').disabled ? anterior.unidadUso : $('insumo-unidad').value,
      actualizadoEn: ahora,
    };
    if (!anterior || nombre !== nombreOriginal) { crudo.nombre = nombre; crudo.marca = ''; }
    if (anterior && Number(anterior.costoUnidad) !== precio) {
      crudo.historialPrecios = [...anterior.historialPrecios,
        { fecha: ahora, precio: anterior.precioCompra, costoUnitario: anterior.costoUnidad }].slice(-24);
    }
    const nuevo = AppMaterials.normalize(crudo);
    if (items.some((m) => m.id !== editandoId && AppMaterials.textKey(nombreVisible(m)) === AppMaterials.textKey(nombreVisible(nuevo)))) {
      return mostrarError('Ya tenés un insumo con ese nombre. Editalo en la lista.');
    }
    if (anterior) {
      const { total } = usos(anterior.id);
      if (total && Number(anterior.costoUnidad) !== precio
        && !confirm(`Se va a actualizar el precio en ${total} ${total === 1 ? 'cálculo' : 'cálculos'} que usan este insumo. Las ventas ya registradas no cambian. ¿Guardar?`)) return;
    }
    const indice = items.findIndex((m) => m.id === editandoId);
    if (indice >= 0) items[indice] = nuevo; else items.unshift(nuevo);
    if (!AppStorage.saveMaterials(items)) return mostrarError('No se pudo guardar. Revisá el espacio del dispositivo.');
    limpiarFormulario();
    render();
    mostrarToast(indice >= 0 ? 'Insumo actualizado' : 'Insumo agregado');
  }

  function borrar(id) {
    if (usos(id).total) return mostrarToast('Lo usa un cálculo: no se puede borrar');
    if (!confirm('¿Borrar este insumo de la lista?')) return;
    AppStorage.saveMaterials(todos().filter((m) => m.id !== id));
    if (editandoId === id) limpiarFormulario();
    render();
    mostrarToast('Insumo borrado');
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('form-insumo').addEventListener('submit', guardar);
    $('btn-cancelar-insumo').addEventListener('click', limpiarFormulario);
    $('buscar-insumo').addEventListener('input', (e) => { busqueda = e.target.value; render(); });
    $('lista-insumos-precios').addEventListener('click', (e) => {
      const boton = e.target.closest('[data-accion]');
      if (!boton) return;
      if (boton.dataset.accion === 'editar') editar(boton.dataset.id);
      if (boton.dataset.accion === 'borrar') borrar(boton.dataset.id);
    });
    /* Si el catálogo cambia en otra pestaña (por ejemplo, la calculadora), se vuelve a mostrar */
    global.addEventListener('storage', (e) => { if (e.key === AppStorage.KEYS.materials) render(); });
    render();
  });
})(window);

const { test, expect } = require('@playwright/test');
const fixture = require('./fixtures/datos-usuarios-v2.7.json');

/* Datos guardados con la versión v2.7.5 (main 753463c), en el formato que hoy tienen quienes usan la app.
   Estas pruebas comprueban que la versión nueva los lee igual y no los cambia al abrir las páginas.
   Valores esperados: los que muestra la v2.7.5 con estos mismos datos. */
const ESPERADO_POR_PROYECTO = {
  "1700000001": [
    "$ 611,67",
    "$ 1.101,00"
  ],
  "1700000002": [
    "$ 2.740,00",
    "$ 4.795,00"
  ],
  "1700000003": [
    "$ 1.187,50",
    "$ 1.959,38"
  ],
  "1700000004": [
    "$ 423,33",
    "$ 719,67"
  ],
  "1700000005": [
    "$ 6.050,00",
    "$ 11.495,00"
  ],
  "1700000006": [
    "$ 345,83",
    "$ 553,33"
  ],
  "1700000007": [
    "$ 4.300,00",
    "$ 7.955,00"
  ],
  "1700000008": [
    "$ 3.400,00",
    "$ 6.800,00"
  ],
  "1700000009": [
    "$ 2.500,00",
    "$ 3.250,00"
  ],
  "1700000010": [
    "$ 3.060,00",
    "$ 5.049,00"
  ],
  "1700000011": [
    "$ 2.970,00",
    "$ 5.346,00"
  ],
  "1700000012": [
    "$ 8.900,00",
    "$ 15.130,00"
  ],
  "9001": [
    "$ 1.975,00",
    "$ 3.160,00"
  ],
  "9002": [
    "$ 9.300,00",
    "$ 15.000,00"
  ],
  "9003": [
    "$ 21.750,00",
    "$ 0,00"
  ]
};

async function cargarDatos(page, url) {
  await page.goto(url);
  await page.evaluate((datos) => {
    localStorage.clear();
    for (const [clave, valor] of Object.entries(datos)) localStorage.setItem(clave, JSON.stringify(valor));
  }, fixture.localStorage);
  await page.reload();
}

const guardado = (page, clave) => page.evaluate((k) => localStorage.getItem(k), clave);

test.describe('Compatibilidad con los datos de la versión anterior', () => {
  test('el cálculo a medias vuelve igual al abrir la calculadora', async ({ page }) => {
    await cargarDatos(page, '/modules/calculadora/');
    await expect(page.locator('#nombre-producto')).toHaveValue('Pan casero');
    await page.locator('.nav-tab').nth(1).click();
    await expect(page.locator('#costo-unitario-display')).toHaveText('$ 1.975,00');
    await page.locator('.nav-tab').nth(2).click();
    await expect(page.locator('#precio-venta-display')).toHaveText('$ 3.160,00');
  });

  test('cada proyecto guardado se abre con el mismo costo y precio', async ({ page }) => {
    await cargarDatos(page, '/modules/calculadora/');
    const vistos = await page.evaluate((ids) => {
      // Intl usa espacio duro entre $ y el número: se normaliza para comparar.
      const texto = (id) => document.getElementById(id).textContent.replace(/\s+/g, ' ').trim();
      return ids.map((id) => {
        cargarProyecto(Number(id));
        return [id, [texto('costo-unitario-display'), texto('precio-venta-display')]];
      });
    }, Object.keys(ESPERADO_POR_PROYECTO));
    expect(Object.fromEntries(vistos)).toEqual(ESPERADO_POR_PROYECTO);
  });

  test('un proyecto plano de archivos viejos se puede abrir', async ({ page }) => {
    await cargarDatos(page, '/modules/calculadora/');
    const costo = await page.evaluate(() => {
      cargarProyecto(9004);
      return document.getElementById('costo-unitario-display').textContent.replace(/\s+/g, ' ').trim();
    });
    expect(costo).toBe('$ 1.500,00');
  });

  test('abrir las tres herramientas no modifica proyectos, materiales ni ventas', async ({ page }) => {
    await cargarDatos(page, '/modules/calculadora/');
    await page.goto('/modules/registrodeventas/');
    await page.goto('/modules/insumos/');
    await page.goto('/modules/calculadora/');
    for (const clave of ['calculadora_proyectos', 'calculadora_materiales', 'ventas_historial']) {
      expect(await guardado(page, clave)).toBe(JSON.stringify(fixture.localStorage[clave]));
    }
  });

  test('el historial de ventas conserva los montos cobrados y la ganancia de entonces', async ({ page }) => {
    await cargarDatos(page, '/modules/registrodeventas/');
    await page.locator('.nav-tab').nth(1).click();
    await expect(page.locator('#page-1')).toContainText('$ 34.420,00');
    await expect(page.locator('#page-1')).toContainText('$ 8.258,64');
    expect(await guardado(page, 'ventas_historial')).toBe(JSON.stringify(fixture.localStorage.ventas_historial));
  });

  for (const nombre of ['backup', 'backupViejo']) {
    test(`restaurar un ${nombre === 'backup' ? 'backup exportado' : 'backup viejo (proyectos y actual)'} deja los mismos datos`, async ({ page }) => {
      await page.goto('/modules/calculadora/');
      const resultado = await page.evaluate((data) => {
        localStorage.clear();
        const restaurado = AppStorage.restoreBackup(data);
        return { restaurado, proyectos: AppStorage.getProjects(), borrador: AppStorage.getCalculatorDraft() };
      }, fixture[nombre]);
      const origen = fixture[nombre];
      expect(resultado.restaurado).toContain('proyectos');
      expect(resultado.proyectos).toEqual(origen.calculadora_proyectos || origen.proyectos);
      expect(resultado.borrador).toEqual(origen.calculadora_autosave || origen.actual);
    });
  }

  test('un link compartido con la versión anterior se abre igual', async ({ page }) => {
    await page.goto('/modules/calculadora/');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/modules/calculadora/?d=' + encodeURIComponent(fixture.linkCompartido));
    await expect(page.locator('#nombre-producto')).toHaveValue('Pan casero');
    await page.locator('.nav-tab').nth(2).click();
    await expect(page.locator('#precio-venta-display')).toHaveText('$ 3.160,00');
  });

  test('las rutas de siempre siguen funcionando y el service worker cachea la versión nueva', async ({ page, request }) => {
    for (const ruta of ['/modules/calculadora/', '/modules/registrodeventas/', '/modules/insumos/', '/shared/costing.js']) {
      expect((await request.get(ruta)).ok()).toBeTruthy();
    }
    const sw = await (await request.get('/sw.js')).text();
    expect(sw).toContain("'/shared/costing.js'");
  });
});

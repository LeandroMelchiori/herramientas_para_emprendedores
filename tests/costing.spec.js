const { test, expect } = require('@playwright/test');

/* Un servicio con gastos fijos: antes el registro de ventas le sumaba una parte de esos gastos al costo */
const claseConGastosFijos = {
  id: 301,
  nombre: 'Clase de tejido',
  datos: {
    nombreProducto: 'Clase de tejido',
    unidades: 1,
    insumos: [{ nombre: 'Lana', cantidad: 1, precio: 500 }],
    servicios: [{ nombre: 'Clase', horas: 1, precio: 2000 }],
    margen: 30,
    modo: 'slider',
    precioManual: 0,
    gastosMensuales: 9600,
    diasLaborales: 24,
  },
};

test.describe('Costo compartido entre calculadora y ventas', () => {
  test('el mismo proyecto da el mismo costo y precio en las dos herramientas', async ({ page }) => {
    await page.goto('/modules/calculadora/');
    await page.evaluate((project) => {
      localStorage.clear();
      AppStorage.saveProjects([project]);
    }, claseConGastosFijos);
    await page.reload();
    const enCalculadora = await page.evaluate(() => {
      const r = resumirProyecto(AppStorage.getProjects()[0]);
      return { costo: r.cost, precio: r.salePrice };
    });

    await page.goto('/modules/registrodeventas/');
    const enVentas = await page.evaluate(() => {
      const r = calcDesdeProyecto(AppStorage.getProjects()[0]);
      return { costo: r.costoUnit, precio: r.precio };
    });

    expect(enCalculadora).toEqual({ costo: 2500, precio: 3250 });
    expect(enVentas).toEqual(enCalculadora);
  });

  test('un proyecto con precio a mano vacío usa el margen', async ({ page }) => {
    await page.goto('/modules/registrodeventas/');
    const precio = await page.evaluate((project) => AppCosting.fromProject({
      ...project, datos: { ...project.datos, modo: 'precio', precioManual: 0 },
    }).precioVenta, claseConGastosFijos);
    expect(precio).toBe(3250);
  });
});

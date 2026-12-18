const { test, expect } = require('@playwright/test');

/* Insumos y precios: solo nombre y precio (la unidad es opcional) y se usan en la calculadora con la cantidad gastada */
test.describe('Insumos y precios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/modules/insumos/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('agrega un insumo con nombre y precio y lo usa la calculadora con media unidad', async ({ page }) => {
    await page.fill('#insumo-nombre', 'Shampoo');
    await page.fill('#insumo-precio', '4500');
    await page.selectOption('#insumo-unidad', 'l');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.locator('#lista-insumos-precios')).toContainText('Shampoo');
    await expect(page.locator('#lista-insumos-precios')).toContainText('por litro');

    await page.getByRole('navigation', { name: 'Cambiar de herramienta' }).getByRole('link', { name: 'Costos' }).click();
    const fila = page.locator('#lista-insumos .row-insumo-wrap').first();
    await fila.getByRole('combobox').fill('Sham');
    await fila.getByRole('option', { name: /Shampoo/ }).click();
    await fila.locator('[data-field="cantidad"]').fill('0.5');
    await expect(page.locator('#total-insumos')).toContainText('2.250');
  });

  test('no deja repetir un nombre ni borrar un insumo que usa un cálculo', async ({ page }) => {
    await page.evaluate(() => {
      AppStorage.saveMaterials([AppMaterials.normalize({ id: 'lana', nombre: 'Lana', calculoDirecto: true, costoDirecto: 900 })]);
      AppStorage.saveProjects([{ id: 1, nombre: 'Bufanda', datos: { insumos: [{ materialId: 'lana', nombre: 'Lana', cantidad: 2, precio: 900 }] } }]);
    });
    await page.reload();
    await expect(page.locator('#lista-insumos-precios')).toContainText('lo usa 1 cálculo guardado');
    await expect(page.locator('[data-accion="borrar"]')).toHaveCount(0);
    await page.fill('#insumo-nombre', ' lana ');
    await page.fill('#insumo-precio', '100');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.locator('#insumo-error')).toContainText('Ya tenés un insumo con ese nombre');
  });

  test('editar el precio de un insumo viejo conserva sus otros datos', async ({ page }) => {
    await page.evaluate(() => AppStorage.saveMaterials([AppMaterials.normalize({
      id: 'harina', nombre: 'Harina', marca: 'Pureza', cantidadPresentacion: 1, unidadPresentacion: 'kg', precioCompra: 1200,
    })]));
    await page.reload();
    await page.locator('[data-accion="editar"][data-id="harina"]').click();
    await expect(page.locator('#insumo-precio')).toHaveValue('1.2');
    await page.fill('#insumo-precio', '1.5');
    await page.getByRole('button', { name: 'Guardar' }).click();
    const harina = await page.evaluate(() => AppStorage.getMaterials()[0]);
    expect(harina).toMatchObject({ id: 'harina', nombre: 'Harina', marca: 'Pureza', costoUnidad: 1.5, unidadUso: 'g', precioCompra: 1200 });
    expect(harina.historialPrecios).toHaveLength(1);
  });
});

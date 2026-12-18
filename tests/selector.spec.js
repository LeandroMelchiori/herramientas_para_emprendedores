const { test, expect } = require('@playwright/test');

/* El selector de arriba lleva de costos a ventas y de vuelta, marcando dónde estás */
test.describe('Selector entre costos y ventas', () => {
  test('pasa de la calculadora al registro de ventas y vuelve', async ({ page }) => {
    await page.goto('/modules/calculadora/');
    const selector = page.getByRole('navigation', { name: 'Cambiar de herramienta' });
    await expect(selector.getByRole('link', { name: 'Costos' })).toHaveAttribute('aria-current', 'page');

    await selector.getByRole('link', { name: 'Ventas' }).click();
    await expect(page).toHaveURL(/\/modules\/registrodeventas\/$/);
    const enVentas = page.getByRole('navigation', { name: 'Cambiar de herramienta' });
    await expect(enVentas.getByRole('link', { name: 'Ventas' })).toHaveAttribute('aria-current', 'page');

    await enVentas.getByRole('link', { name: 'Insumos' }).click();
    await expect(page).toHaveURL(/\/modules\/insumos\/$/);
    const enInsumos = page.getByRole('navigation', { name: 'Cambiar de herramienta' });
    await expect(enInsumos.getByRole('link', { name: 'Insumos' })).toHaveAttribute('aria-current', 'page');

    await enInsumos.getByRole('link', { name: 'Costos' }).click();
    await expect(page).toHaveURL(/\/modules\/calculadora\/$/);
  });
});

test('con un cálculo a medias, pasar a Ventas no pregunta y al volver sigue ahí', async ({ page }) => {
  let pregunto = false;
  page.on('dialog', async (dialog) => { pregunto = true; await dialog.dismiss(); });
  await page.goto('/modules/calculadora/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.fill('#nombre-producto', 'Corte de pelo');
  await page.getByRole('navigation', { name: 'Cambiar de herramienta' }).getByRole('link', { name: 'Ventas' }).click();
  await expect(page).toHaveURL(/\/modules\/registrodeventas\/$/);
  await page.getByRole('navigation', { name: 'Cambiar de herramienta' }).getByRole('link', { name: 'Costos' }).click();
  await expect(page.locator('#nombre-producto')).toHaveValue('Corte de pelo');
  expect(pregunto).toBe(false);
});

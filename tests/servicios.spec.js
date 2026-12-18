const { test, expect } = require('@playwright/test');

/* Elegir "Un servicio" cambia los pasos: tu tiempo pasa a ser el costo principal y no hay tandas */
test.describe('Calculadora para servicios', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/modules/calculadora/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('un corte de pelo suma tu tiempo y no divide por unidades', async ({ page }) => {
    await page.getByRole('button', { name: /Un servicio/ }).click();
    await expect(page.getByRole('button', { name: /Un servicio/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#unidades')).toBeHidden();
    await expect(page.locator('.nav-tab').nth(1)).toContainText('Tiempo');

    await page.fill('#nombre-producto', 'Corte de pelo');
    await page.locator('.nav-tab').nth(1).click();
    await page.fill('#horas-trabajo', '1');
    await page.fill('#valor-hora', '8000');
    await expect(page.locator('#total-tiempo')).toContainText('8.000');
    await expect(page.locator('#costo-unitario-display')).toContainText('8.000');
    await expect(page.getByText('Costo por trabajo')).toBeVisible();

    await page.locator('.nav-tab').nth(2).click();
    await expect(page.locator('#precio-venta-display')).toContainText('12.000');
  });

  test('el servicio queda guardado al recargar y vuelve como servicio', async ({ page }) => {
    await page.getByRole('button', { name: /Un servicio/ }).click();
    await page.locator('.nav-tab').nth(1).click();
    await page.fill('#horas-trabajo', '2');
    await page.fill('#valor-hora', '5000');
    await page.waitForTimeout(700);
    await page.reload();
    await expect(page.getByRole('button', { name: /Un servicio/ })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.nav-tab').nth(1).click();
    await expect(page.locator('#valor-hora')).toHaveValue('5000');
    await expect(page.locator('#costo-unitario-display')).toContainText('10.000');
  });

  test('un proyecto viejo sin tipo se abre como producto', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Un producto/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#unidades')).toBeVisible();
  });
});

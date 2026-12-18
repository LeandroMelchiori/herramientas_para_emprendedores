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

  test('el asistente calcula cuánto vale tu hora y lo usa en el servicio', async ({ page }) => {
    await page.getByRole('button', { name: /Un servicio/ }).click();
    await page.locator('.nav-tab').nth(1).click();
    await page.getByRole('button', { name: /cuánto vale tu hora/ }).click();
    await page.fill('#vh-sueldo', '600000');
    await page.fill('#vh-gastos', '60000');
    await page.fill('#vh-horas', '40');
    // 40 h por semana × 4,33 semanas × 65 % cobrable ≈ 113 h; 660.000 / 112,67 h ≈ $ 5.858 la hora.
    await expect(page.locator('#vh-resultado')).toContainText('5.857');
    await page.locator('#vh-usar').click();
    await expect(page.locator('#valor-hora')).toHaveValue('5858');
    await expect(page.locator('#modal-valor-hora')).toBeHidden();
  });

  test('avisa cuando las horas del mes no alcanzan para la meta', async ({ page }) => {
    await page.getByRole('button', { name: /Un servicio/ }).click();
    await page.locator('.nav-tab').nth(1).click();
    await page.fill('#horas-trabajo', '2');
    await page.fill('#valor-hora', '5000');
    await page.locator('.nav-tab').nth(3).click();
    await page.fill('#gastos-mensuales', '100000');
    await page.fill('#meta-ingresos', '600000');
    await page.fill('#horas-semana', '20');
    // 20 h × 4,33 × 65 % ≈ 56 h: entran 28 trabajos de 2 h, y la meta pide 47.
    await expect(page.locator('#capacidad-resultado')).toContainText('Te entran hasta 28 trabajos');
    await expect(page.locator('#capacidad-resultado')).toContainText('te faltan 19');
    await page.fill('#horas-semana', '40');
    await expect(page.locator('#capacidad-resultado')).toContainText('Te alcanzan');
  });

  test('un ejemplo por rubro carga filas sin precios', async ({ page }) => {
    await page.getByRole('button', { name: /Un servicio/ }).click();
    await page.selectOption('#plantilla-rubro', 'peluqueria');
    await expect(page.locator('#nombre-producto')).toHaveValue('Corte y peinado');
    await expect(page.locator('#lista-insumos input[aria-label^="Nombre"]').first()).toHaveValue('Shampoo');
    await page.locator('.nav-tab').nth(1).click();
    await expect(page.locator('#horas-trabajo')).toHaveValue('1');
  });
});

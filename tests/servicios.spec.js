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

  test('suma el traslado y los gastos por trabajo o por comisión', async ({ page }) => {
    await page.getByRole('button', { name: /Un servicio/ }).click();
    await page.locator('.nav-tab').nth(1).click();
    await page.fill('#horas-trabajo', '1');
    await page.fill('#valor-hora', '8000');
    await page.getByLabel('Voy a domicilio o me traslado').check();
    await page.fill('#traslado-costo', '3000');
    await page.fill('#traslado-horas', '1');
    // viaje 3.000 + 1 h de viaje a 8.000
    await expect(page.locator('#total-traslado')).toContainText('11.000');

    await page.getByLabel('Cómo se cobra el servicio 1').selectOption('trabajo');
    await page.getByLabel('Monto por trabajo del servicio 1').fill('2000');
    await page.getByLabel('Cómo se cobra el servicio 2').selectOption('porcentaje');
    await page.getByLabel('Porcentaje del precio del servicio 2').fill('6');
    await expect(page.locator('#costo-unitario-display')).toContainText('21.000');
    // 21.000 × 1,5 ÷ (1 − 0,06): la comisión se paga sobre el precio final
    await page.locator('.nav-tab').nth(2).click();
    await expect(page.locator('#precio-venta-display')).toContainText('33.510,64');
  });

  test('calcula un paquete de sesiones y los precios por cantidad de personas', async ({ page }) => {
    await page.getByRole('button', { name: /Un servicio/ }).click();
    await page.getByLabel('Nombre del material 1').fill('Comida');
    await page.locator('#lista-insumos [data-field="precio"]').first().fill('2000');
    await page.getByLabel('Los materiales son por persona (eventos, catering)').check();
    await page.fill('#personas', '30');
    await expect(page.locator('#total-insumos')).toContainText('60.000');
    await page.locator('.nav-tab').nth(1).click();
    await page.fill('#horas-trabajo', '6');
    await page.fill('#valor-hora', '5000');
    await page.locator('.nav-tab').nth(2).click();
    // 60.000 de comida + 30.000 de tiempo, con 50 % de margen
    await expect(page.locator('#precio-venta-display')).toContainText('135.000');
    await expect(page.locator('#tabla-personas')).toContainText('4.500,00');

    await page.fill('#paquete-sesiones', '4');
    await page.fill('#paquete-descuento', '10');
    await expect(page.locator('#paquete-resultado')).toContainText('486.000');
    await page.fill('#paquete-descuento', '60');
    await expect(page.locator('#paquete-resultado')).toContainText('no cubre tus costos');
  });

  test('arma un presupuesto para el cliente sin mostrar los costos', async ({ page }) => {
    // jsPDF de mentira: guarda los textos del PDF para revisarlos
    await page.route('**/jspdf.umd.min.js', (route) => route.fulfill({
      contentType: 'application/javascript',
      body: `window.__pdf = { textos: [], archivo: null };
        window.jspdf = { jsPDF: function () {
          const self = this; const nada = () => self;
          ['setFillColor','rect','setTextColor','setFont','setFontSize','setDrawColor','line','addPage'].forEach((m) => { self[m] = nada; });
          self.text = (t) => { window.__pdf.textos.push([].concat(t).join(' ')); return self; };
          self.splitTextToSize = (t) => [t];
          self.save = (f) => { window.__pdf.archivo = f; };
        } };`,
    }));
    await page.reload();
    await page.getByRole('button', { name: /Un servicio/ }).click();
    await page.fill('#nombre-producto', 'Clase de guitarra');
    await page.locator('.nav-tab').nth(1).click();
    await page.fill('#horas-trabajo', '1');
    await page.fill('#valor-hora', '8000');
    await page.locator('.nav-tab').nth(3).click();

    await page.getByRole('button', { name: 'Hacer un presupuesto para el cliente' }).click();
    await page.fill('#presupuesto-cliente', 'Juan Pérez');
    await page.fill('#presupuesto-validez', '7');
    await page.getByRole('button', { name: /Descargar presupuesto/ }).click();

    const pdf = await page.evaluate(() => window.__pdf);
    const texto = pdf.textos.join(' | ').replace(/\s+/g, ' ');
    expect(pdf.archivo).toBe('presupuesto-juan-perez.pdf');
    expect(texto).toContain('Juan Pérez');
    expect(texto).toContain('Clase de guitarra');
    expect(texto).toContain('12.000,00');
    expect(texto).toContain('7 días');
    expect(texto).not.toMatch(/costo|ganancia|margen/i);
  });
});

const { test, expect } = require('@playwright/test');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');

const lite = '/modules/taskflow-lite/';
const catalog = '/modules/herramientasdigitales/';
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };

async function serveCopy(directory) {
  let revision = 0;
  const server = createServer(async (req, res) => {
    let name = new URL(req.url, 'http://localhost').pathname;
    if (name.endsWith('/')) name += 'index.html';
    try {
      let body = await readFile(path.join(directory, name));
      if (name === '/sw.js' && revision) body = body.toString().replace("'v2.7.6'", "'v2.7.7'");
      res.writeHead(200, { 'Content-Type': types[path.extname(name)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { origin: 'http://127.0.0.1:' + server.address().port, update: () => { revision++; }, close: () => { server.closeAllConnections(); server.close(); } };
}

async function expectController(page, pathname) {
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toBe(new URL(pathname, page.url()).href);
}

async function createTask(page, name) {
  await page.getByRole('button', { name: 'Crear nueva tarea' }).click();
  const dialog = page.getByRole('dialog', { name: 'Crear tarea' });
  await dialog.getByRole('textbox', { name: 'Nueva tarea' }).fill(name);
  await dialog.getByRole('button', { name: 'Agregar', exact: true }).click();
  await expect(dialog).toBeHidden();
}

test('abre Lite desde Gestión y conserva los datos y las cachés al actualizar la suite', async ({ browser }) => {
  const host = await serveCopy(path.resolve(__dirname, '..'));
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'allow' });
  // El ensayo solo necesita los recursos propios del servidor de prueba.
  await context.route(/^https:\/\//, route => route.abort());
  try {
    const catalogPage = await context.newPage();
    await catalogPage.goto(host.origin + catalog, { waitUntil: 'domcontentloaded' });
    await expectController(catalogPage, '/sw.js');
    await catalogPage.evaluate(async () => {
      localStorage.setItem('THEME_V1', 'prueba-ajena');
      await caches.open('economiasocial-taskflow-lite-shell-0000000000000000');
      await caches.open('app-v9.9.9');
      const cache = await caches.open('otra-herramienta');
      await cache.put('/otro-modulo/ficha', new Response('contenido ajeno'));
    });
    const page = await context.newPage();
    await page.goto(host.origin + catalog, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Gestión', exact: true }).click();
    await page.getByRole('link', { name: /Abrir TaskFlow Lite/ }).click();
    await expectController(page, lite + 'sw.js');
    await createTask(page, 'Despachar muestra ficticia');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('taskflow-lite:TODOS_V1'))).toContain('Despachar muestra ficticia');
    expect(await page.evaluate(() => localStorage.getItem('THEME_V1'))).toBe('prueba-ajena');
    await page.evaluate(() => fetch('/shared/base.css'));
    await catalogPage.evaluate(() => fetch('/modules/taskflow-lite/manifest.json'));
    const cached = await page.evaluate(async () => {
      const names = await caches.keys();
      const paths = async prefix => {
        const cache = await caches.open(names.find(name => name.startsWith(prefix)));
        return (await cache.keys()).map(request => new URL(request.url).pathname);
      };
      return { lite: await paths('economiasocial-taskflow-lite-shell-'), host: await paths('economiasocial-suite-app-') };
    });
    const cacheNames = await page.evaluate(() => caches.keys());
    expect(cacheNames).not.toContain('economiasocial-taskflow-lite-shell-0000000000000000');
    expect(cacheNames).toContain('economiasocial-suite-app-v2.7.6');
    expect(cacheNames).toContain('otra-herramienta');
    expect(cached.lite.every(url => url.startsWith(lite))).toBeTruthy();
    expect(cached.host.some(url => url.startsWith(lite))).toBeFalsy();
    host.update();
    await catalogPage.evaluate(async () => { await (await navigator.serviceWorker.getRegistration('/')).update(); });
    await expect.poll(() => page.evaluate(() => caches.keys())).toContain('economiasocial-suite-app-v2.7.7');
    await expect.poll(() => page.evaluate(() => caches.keys())).not.toContain('economiasocial-suite-app-v2.7.6');
    await expectController(page, lite + 'sw.js');
    expect(await page.evaluate(() => caches.keys())).toContain('app-v9.9.9');
    expect(await page.evaluate(async () => (await (await caches.open('otra-herramienta')).match('/otro-modulo/ficha')).text())).toBe('contenido ajeno');
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('button', { name: 'Tareas', exact: true }).click();
    await expect(page.getByText('Despachar muestra ficticia', { exact: true })).toBeVisible();
    await createTask(page, 'Anotar entrega sin red');
    await page.reload();
    await page.getByRole('button', { name: 'Tareas', exact: true }).click();
    await expect(page.getByText('Anotar entrega sin red', { exact: true })).toBeVisible();
    await catalogPage.goto(host.origin + '/modules/calculadora/');
    await expect(catalogPage.locator('h1').first()).toBeVisible();
    expect(await catalogPage.evaluate(async () => { try { await fetch('/otro-modulo/ficha'); return true; } catch { return false; } })).toBeFalsy();
  } finally { await context.close(); host.close(); }
});

test('restaura el archivo JSON exportado desde otro origen y perfil', async ({ browser }) => {
  const root = path.resolve(__dirname, '..');
  const original = await serveCopy(process.env.TASKFLOW_ORIGINAL_DIST || root);
  const target = await serveCopy(root);
  const prior = await browser.newContext({ serviceWorkers: 'block' });
  const next = await browser.newContext({ viewport: { width: 375, height: 812 } });
  try {
    const page = await prior.newPage();
    await page.goto(original.origin + (process.env.TASKFLOW_ORIGINAL_DIST ? '/' : lite));
    await createTask(page, 'Preparar muestra JSON');
    await page.getByRole('button', { name: 'Exportar / importar', exact: true }).click();
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar backup completo' }).click();
    const file = await (await downloading).path();
    const exported = JSON.parse(await readFile(file, 'utf8'));
    expect(exported.todos.map(todo => todo.text)).toContain('Preparar muestra JSON');
    const fresh = await next.newPage();
    await fresh.goto(target.origin + lite);
    await fresh.getByRole('button', { name: 'Exportar / importar', exact: true }).click();
    await fresh.getByLabel('Importar backup JSON').setInputFiles({ name: 'agenda-ficticia.json', mimeType: 'application/json', buffer: await readFile(file) });
    const preview = fresh.getByRole('region', { name: 'Previsualizacion de importacion' });
    await expect(preview).toContainText('agenda-ficticia.json');
    await preview.getByRole('button', { name: 'Restaurar backup' }).click();
    await expect(fresh.getByText(/Backup restaurado/)).toBeVisible();
    await fresh.reload();
    await fresh.getByRole('button', { name: 'Tareas', exact: true }).click();
    await expect(fresh.getByText('Preparar muestra JSON', { exact: true })).toBeVisible();
  } finally { await prior.close(); await next.close(); original.close(); target.close(); }
});

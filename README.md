<div align="center">

# 🧰 Herramientas para Emprendedores

### Suite web gratuita para la gestión cotidiana de emprendimientos

[![Demo](https://img.shields.io/badge/Demo-economiasocial.sachadev.me-0B6E4F?style=for-the-badge)](https://economiasocial.sachadev.me)
![PWA](https://img.shields.io/badge/PWA-Offline-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)

</div>

**Herramientas para Emprendedores** es una aplicación web progresiva creada para acompañar a emprendedores de la economía social en tareas concretas de gestión, comercialización y comunicación.

El proyecto se utiliza en actividades vinculadas con la **Dirección de Economía Social del Gobierno de Santa Fe** y prioriza tres criterios: acceso gratuito, funcionamiento desde el celular y privacidad de la información.

La interfaz prioriza tareas concretas, lectura clara y controles cómodos en celular. La portada muestra las cinco herramientas desde el primer vistazo, con opciones expresadas como acciones simples, y los módulos mantienen una identidad visual común y accesible.

🔗 **Aplicación publicada:** [economiasocial.sachadev.me](https://economiasocial.sachadev.me)

---

## 🎯 Problema que resuelve

Muchos emprendimientos gestionan costos, precios, ventas y comunicación utilizando anotaciones dispersas o herramientas que requieren conocimientos previos. Esta suite reúne funciones frecuentes en una experiencia sencilla y sin necesidad de crear una cuenta.

- Los cálculos y registros se realizan en el navegador.
- Los datos permanecen en el dispositivo del usuario.
- La aplicación puede instalarse y utilizarse sin conexión después de la primera visita.
- Cada módulo puede utilizarse de manera independiente.

- **Calculadora de costos:** insumos, servicios, margen, punto de equilibrio, proyectos, autoguardado y PDF.
- **Insumos y precios:** lista de lo que se compra con nombre y precio, que la calculadora usa al elegir cada insumo.
- **Guia de prompts IA:** biblioteca, busqueda, filtros, favoritos y prompts propios.
- **Combinador de colores:** armonias, contraste WCAG, simulacion de daltonismo, extraccion desde fotos y exportacion.
- **Herramientas digitales:** catalogo gratuito con busqueda, favoritos y recomendaciones.
- **Registro de ventas:** carrito, descuentos, medios de pago, ventas pendientes, snapshots contables, historial y resumen mensual en PDF.

## 🧩 Módulos

### 🧮 Calculadora de costos

Permite construir el costo de un producto o de un servicio y estimar un precio de venta sostenible.

- Al empezar se elige **Un producto** o **Un servicio**. En servicios no hay tandas: el costo es por trabajo, el segundo paso se llama **Tiempo** y pide cuántas horas lleva cada trabajo y cuánto vale tu hora, más otros gastos (luz, alquiler por hora, ayudantes). En servicios, el punto de equilibrio y la meta cuentan lo que cobrás por tu hora como parte de lo que te queda, así tu tiempo no se descuenta dos veces. Los proyectos guardados antes se abren como producto.
- Si no sabés cuánto vale tu hora, el botón **¿No sabés cuánto vale tu hora? Calculala** abre un asistente: cuánto querés ganar por mes, tus gastos fijos del mes, cuántas horas trabajás por semana y qué parte de ese tiempo cobrás (lo demás es compras, mensajes, traslados). Con **Usar este valor** completa el valor de tu hora, los gastos fijos y la meta. Lo que cargás queda guardado para la próxima vez.
- Quien va a domicilio marca **Voy a domicilio o me traslado** y anota el costo del viaje y las horas de viaje. El viaje se suma al costo, las horas se cuentan al valor de tu hora y también se descuentan de las horas disponibles.
- Cada gasto de la lista elige cómo se cobra: **por hora** (horas × precio, como siempre), **por trabajo** o **por tanda** (un monto fijo) o **% del precio** para comisiones como las de Mercado Pago o una app de turnos. La comisión se calcula sobre el precio final, así el margen elegido queda limpio. Las filas guardadas antes siguen siendo por hora.
- Para eventos o catering, **Los materiales son por persona** multiplica los materiales por la cantidad de personas. En Precio aparece una tabla con el precio total y por persona para 20, 50 y 100 personas, con el mismo margen.
- **Paquete de sesiones** (clases, tratamientos): con la cantidad de sesiones y el descuento muestra el total, lo que vale cada sesión y la ganancia que deja. Avisa si el descuento no cubre los costos.
- **Hacer un presupuesto para el cliente** (en Resumen, solo servicios): descarga un PDF con el nombre del cliente, el precio, lo que incluye, el paquete si lo hay, una nota y hasta cuándo vale. No muestra costos ni ganancia.
- En servicios, **Empezar desde un ejemplo** carga las filas típicas de seis rubros (peluquería, manicuría y estética, clases particulares, arreglos y reparaciones, diseño y redes, catering y eventos) con los precios en blanco, para completar con los de cada uno.
- En el paso Ventas, los servicios tienen **¿Te alcanzan las horas?**: con las horas que trabajás por semana calcula cuántos trabajos te entran en el mes y avisa si el punto de equilibrio o tu meta piden más de los que podés hacer.

- Catálogo central de materiales con nombre y costo unitario.
- Fila compacta: nombre, cantidad, costo unitario y total automático (cantidad × costo unitario), sin tarjetas ni campos extra de compra.
- La marca y la medida se escriben en el nombre, por ejemplo «Harina Pureza — 1 kg». Cada presentación se guarda con un nombre distinto; el texto no se interpreta ni convierte automáticamente.
- Los materiales vinculados protegen sus datos y permiten editar la cantidad usada. «Editar solo en este cálculo» desvincula al cambiar un dato; la edición central solicita confirmación y muestra cuántos proyectos afecta.
- Una sola acción «Editar» despliega las opciones de edición local o del catálogo, con una explicación de su alcance. Se cierra con Escape o al salir de la fila y conserva la protección del material.
- Cantidades fraccionarias: para un material de 1 kg con costo unitario de $1500, una cantidad de 0,25 da un total de $375.
- Búsqueda y guardado desde la misma fila, con validación de nombres duplicados. Los datos siguen siendo locales y las ventas registradas conservan su costo histórico.
- Vinculacion de un mismo material con varios productos y actualizacion automatica de costos.
- Los materiales anteriores conservan su unidad de cálculo, conversiones y precios; se indica esa base en el nombre visible para no reinterpretar cantidades ya cargadas. Se conserva el historial breve de precios.
- Insumos manuales compatibles con proyectos anteriores, mano de obra y produccion por tanda.
- Costo unitario y precio sugerido.
- Margen de ganancia editable mediante slider e input numérico.
- Cálculo inverso del margen.
- Punto de equilibrio mensual y diario.
- Comparación de escenarios de precio.
- Guardado y autoguardado de proyectos.
- Busqueda y paginacion de proyectos guardados.
- Previsualizacion del precio de venta y la proporcion entre costo y ganancia.
- Duplicación, exportación, importación y backup en JSON.
- Estado compartible mediante URL.
- Resumen descargable en PDF.
- Soporte para ARS, UYU, CLP, MXN y USD.

### 📦 Insumos y precios

Lista aparte, en `/modules/insumos/`, de lo que se compra para trabajar. Cada insumo tiene solo **nombre** y **precio**, y opcionalmente a qué corresponde el precio (unidad, kg, litro, metro…). En la calculadora se elige el insumo y se pone cuánto se usó, con decimales (2, 0,5): el total de la fila sale solo. Si cambia un precio, se cambia acá una vez y se actualizan los cálculos que lo usan; las ventas ya registradas no cambian. No lleva stock. Usa la misma lista que **Administrar materiales** y no borra datos que los insumos ya tenían (marca, presentación, historial de precios). Un insumo que usa un cálculo no se puede borrar ni cambiar de unidad.

Las tres herramientas de gestión (Costos, Ventas e Insumos) tienen arriba un selector para pasar de una a otra.

### 🛒 Registro de ventas

Utiliza los productos guardados en la calculadora para registrar operaciones reales.

- Carrito con uno o varios productos y precio final editable.
- Snapshot del costo, ingreso y ganancia al momento de cada venta.
- Etiquetas para identificar clientes, ferias o canales.
- Medios de pago: efectivo, transferencia y tarjeta.
- Registro de ventas fiadas, señas, pagos parciales y saldo pendiente.
- Cronología de cobros con fecha, monto y medio de pago.
- Historial con filtros por hoy, semana, mes o período completo, y anulación reversible.
- Registro de gastos reales por categoría y gastos recurrentes mensuales.
- Panel mensual con facturación, cobros, costos, ganancias y resultado de caja.
- Productos más vendidos y rentables, ticket promedio y descuentos.
- Cierre mensual con snapshot y reapertura explícita.
- Exportación de resumen PDF con selector de período específico.
- Backup y restauración integral de ventas, gastos y cierres.

### 🤖 Guía de prompts para IA

Biblioteca práctica para utilizar ChatGPT y otras herramientas de IA en tareas del emprendimiento.

- Más de 40 prompts organizados por categoría.
- Búsqueda y filtros en tiempo real.
- Favoritos guardados localmente.
- Copiado al portapapeles.
- Creación, edición y eliminación de prompts propios.
- Exportación e importación de prompts personalizados.
- Categorías para redes sociales, atención, finanzas, ventas y organización.

### 🎨 Combinador de colores

Ayuda a construir y evaluar paletas para una identidad visual.

- Rueda HSL interactiva mediante Canvas.
- Paletas complementarias, análogas, triádicas, split, cuadradas y monocromáticas.
- Verificación de contraste WCAG AA y AAA.
- Simulación de protanopía, deuteranopía y tritanopía.
- Extracción de colores desde una imagen.
- Guardado de paletas en el navegador.
- Compartir paletas mediante URL.
- Copiar valores HEX o variables CSS.
- Exportación de la paleta como imagen PNG.

### 📱 Herramientas de marketing digital

Directorio curado de recursos gratuitos para mejorar presencia digital y comercialización.

- Organización por categorías.
- Buscador y filtros persistentes.
- Recursos para diseño, contenido, redes sociales, comercio electrónico y productividad.
- Enlaces externos acompañados por una explicación de uso.

Los tres ultimos modulos usan el mismo esquema simple: `index.html`, `styles.css` y `app.js`.

## 📲 Progressive Web App

La suite está preparada como PWA:

- instalación en Android, iOS y escritorio;
- shell disponible offline;
- estrategia `stale-while-revalidate` para archivos actualizables;
- caché versionada para evitar mantener versiones antiguas;
- aviso cuando existe una actualización;
- recursos principales precargados por el Service Worker `v2.7.5`.

No requiere tienda de aplicaciones ni un backend para funcionar.

No hay sincronizacion entre dispositivos. Para trasladar o proteger los datos se debe descargar y restaurar el archivo de backup.

## 🔐 Privacidad

La aplicación está diseñada con un enfoque local-first:

- no solicita registro ni inicio de sesión;
- no almacena información de usuarios en una base de datos remota;
- proyectos, ventas, prompts y paletas permanecen en `localStorage`;
- los backups se generan en el dispositivo;
- las estadísticas se recopilan con GoatCounter sin cookies publicitarias;
- no se crean perfiles de seguimiento entre sitios.

La política completa está disponible en [economiasocial.sachadev.me/privacidad.html](https://economiasocial.sachadev.me/privacidad.html).

La página de privacidad incluye un índice por temas, texto de lectura de al menos 16 px, navegación por teclado, enlaces de regreso y una presentación para impresión. No muestra una sección de consultas ni un contacto provisional hasta contar con un correo específico. Se conservan las declaraciones de la política y su fecha original; la revisión de interfaz no implica una validación legal del texto.

## Desarrollo

## 🧱 Arquitectura

```text
index.html
   │
   ├── Calculadora ──────────────┐
   ├── Registro de ventas ◄──────┤ localStorage compartido
   ├── Guía de prompts           │
   ├── Combinador de colores     │
   └── Herramientas digitales ───┘

Service Worker ─► caché offline y actualización de recursos
GoatCounter    ─► analítica anónima y eventos de uso
Vercel         ─► publicación estática y headers de caché
```

El registro de ventas lee los proyectos creados en la calculadora y resuelve los materiales vinculados con su precio vigente. Al confirmar una venta conserva un snapshot del costo, por lo que los cambios posteriores no alteran el historial.

Las dos herramientas tienen arriba un selector **Costos | Ventas** para pasar de una a otra sin volver al inicio.

La calculadora, su lista de proyectos y el registro de ventas calculan el costo y el precio con el mismo archivo (`shared/costing.js`), así un producto o servicio vale lo mismo en las dos herramientas. Los gastos fijos del mes no se suman al costo de cada venta: se cubren con la ganancia, como muestra el punto de equilibrio.

### Compatibilidad con los datos guardados

Los cambios solo agregan campos: no se renombra ni se borra ninguna clave de `localStorage` ni ningún dato de proyectos, materiales o ventas. `tests/fixtures/datos-usuarios-v2.7.json` tiene datos guardados con la versión v2.7.5 (proyectos, insumos vinculados, cálculo a medias, ventas, un backup nuevo, uno viejo y un link compartido) y `tests/compatibilidad.spec.js` comprueba que se abren con los mismos valores y que abrir las herramientas no los modifica.

---

## 🛠️ Stack

| Área | Tecnología |
|---|---|
| Interfaz | HTML5, CSS3 y JavaScript vanilla |
| Persistencia | `localStorage` y archivos JSON |
| Gráficos y exportación | Canvas API, jsPDF |
| PWA | Service Worker y Web App Manifest |
| Accesibilidad visual | Cálculos de contraste WCAG y simulación de daltonismo |
| Analytics | GoatCounter |
| Testing | Playwright |
| Deploy | Vercel |

El proyecto no utiliza framework frontend ni proceso de build para la aplicación principal.

---

## 📂 Estructura

```text
/
├── index.html
├── privacidad.html
├── manifest.json
├── sw.js
├── pwa.js
├── analytics.js
├── backup.js                   ← backup/restauración compartido entre módulos
├── vercel.json
├── demo-productos.json         ← datos de demo para talleres (importar con Restaurar)
├── shared/
│   ├── migrations.js
│   ├── storage.js
│   ├── materials.js            ← conversiones y resolucion central de precios
│   ├── costing.js              ← cálculo de costo y precio que usan calculadora y ventas
│   ├── format.js
│   └── ui.js
├── assets/
├── modules/
│   ├── calculadora/             ← incluye materials.js para gestionar el catalogo
│   ├── insumos/                 ← lista de insumos con nombre y precio
│   ├── registrodeventas/
│   ├── guiadeprompts/
│   ├── combinadordecolores/
│   └── herramientasdigitales/
└── tests/
    ├── smoke.spec.js
    ├── calculadora.spec.js
    ├── registrodeventas.spec.js
    ├── sales-domain.spec.js
    ├── accounting.spec.js
    ├── payments-ui.spec.js
    ├── dashboard.spec.js
    ├── extended-flows.spec.js
    ├── storage.spec.js
    ├── domain.spec.js
    ├── compatibility.spec.js
    ├── backup-safety.spec.js
    └── pwa-assets.spec.js
```

---

## 🚀 Ejecución local

Al ser un sitio estático, puede abrirse mediante cualquier servidor HTTP local.

```bash
git clone https://github.com/LeandroMelchiori/herramientas_para_emprendedores.git
cd herramientas_para_emprendedores
npm install
npm run serve
```

Abrir `http://localhost:3000`.

> Se recomienda un servidor HTTP en lugar de abrir `index.html` directamente para que el Service Worker y las rutas funcionen correctamente.

---

## ✅ Pruebas

El repositorio incluye pruebas end-to-end con Playwright, incluidas pruebas de aceptación del catálogo central:

- carga sin errores de los cinco módulos;
- autoguardado, proyectos y materiales vinculados de la calculadora;
- conversiones de peso, volumen, longitud y unidades;
- precios manuales por debajo del costo y restauracion de referencias vinculadas;
- costos, margen, punto de equilibrio y precio manual;
- carrito, snapshots, ventas pendientes y pagos parciales;
- gastos reales, anulaciones reversibles y cierres mensuales;
- backup version 6 y compatibilidad con formatos anteriores;
- conversiones, armonías y contraste de colores;
- catálogos editoriales de prompts y herramientas.

```bash
npm test
```

Las pruebas validan los flujos funcionales sin Service Worker activo.

---

## ☁️ Deploy

La aplicación se publica como sitio estático en Vercel. `vercel.json` controla los headers de caché y evita que el navegador conserve versiones antiguas del Service Worker o del manifest.

Cada despliegue actualiza la versión de caché para que la PWA reciba los cambios sin perder la información almacenada localmente.

---

## Próximas mejoras

- Ampliar la cobertura end-to-end a la calculadora, prompts y combinador de colores.
- Incorporar exportaciones tabulares del historial de ventas.
- Mejorar herramientas de análisis mensual y comparación entre períodos.
- Agregar importación guiada y validación más detallada de backups.
- Continuar las pruebas de accesibilidad y uso en dispositivos de gama baja.

Al agregar nuevas páginas o assets:

1. Agregarlos a `PRECACHE` en `sw.js` si deben funcionar offline.
2. Incrementar `VERSION` en `sw.js`.
3. Ejecutar `npm test`.
4. Hacer push de la rama aprobada.

## Autor

Desarrollado por **Leandro Sacha Melchiori**.

- [GitHub](https://github.com/LeandroMelchiori)
- [LinkedIn](https://www.linkedin.com/in/leandromelchiori-developer/)

### Bibliotecas de recursos e IA

Las bibliotecas conservan su identidad oscura: IA usa acentos cian y bloques de colores; marketing mantiene las tarjetas con colores de marca. Los ejemplos y las descripciones se muestran completos, sin desplegables. Comparten navegación institucional, encabezados compactos y controles legibles en celular. Se conservan las claves de favoritos y los textos propios.

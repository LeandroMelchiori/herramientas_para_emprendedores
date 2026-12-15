# TaskFlow Lite

La ficha de Gestión abre una copia estática en `/modules/taskflow-lite/`. El sitio sirve los archivos de `modules/taskflow-lite` directamente. Para regenerarlos desde el commit fijado en [TaskFlow #8](https://github.com/LeandroMelchiori/React-ToDoList/pull/8), usar Node 24, npm, Git y Python 3 desde la raíz:

    sh tools/taskflow-lite/build.sh
    git diff -- modules/taskflow-lite

El script aplica la adaptación de subruta a una copia temporal y usa el lockfile del origen. La revisión del worker identifica el contenido del shell. La app guarda su propia IndexedDB y sus preferencias bajo claves exclusivas. El worker solo sirve los archivos enumerados de la Lite. El worker raíz conserva las cachés con nombres genéricos heredados, porque otros módulos podrían haberlas creado. Solo limpia las versiones de su propio espacio de nombres.

Para traer una agenda desde otro dominio, exportá el backup JSON en el navegador original. En la Lite elegí Exportar / importar, seleccioná el archivo, revisá la vista previa y confirmá la restauración. Los adjuntos permanecen en el navegador de origen. La instalación, las preferencias y el historial de backups también son locales.

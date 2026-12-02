# Sensores y capacidades físicas — PerfumeStore

## Implementación

Se conserva la cámara y galería de perfumes y el servicio de geolocalización de Inicio. Se agrega el acelerómetro como una capacidad nueva en Inicio, sin cambiar las APIs PHP ni la base de datos.

- `@capacitor/motion` 8.0.1: plugin basado en las APIs web de movimiento.
- `Motion.addListener('accel', ...)`: suscripción a los eventos del dispositivo.
- `accelerationIncludingGravity`: componentes X, Y y Z con gravedad, en m/s². X y Y corresponden a los ejes del plano de la pantalla y Z es perpendicular a ella. En reposo, la magnitud suele estar cerca de 9.81 m/s², no necesariamente en cada eje.
- `interval`: intervalo informado por el evento, en milisegundos; no es el intervalo de refresco de la pantalla.
- El indicador de movimiento es una estimación: compara la aceleración lineal disponible y la variación del vector con gravedad contra un umbral de 0.8 m/s². No mide velocidad ni prueba que el dispositivo esté completamente inmóvil. La interfaz se actualiza como máximo cada 150 ms y conserva brevemente una detección para facilitar su lectura.
- Los valores se reciben del sensor, no se simulan. Si no llegan datos válidos durante seis segundos tras activar la escucha, se muestra un mensaje de error. Al detener, salir de Inicio o pasar a segundo plano se elimina la suscripción; se conservan en pantalla los últimos valores, sin actualizarlos.
- Cuando el navegador exige permiso explícito de movimiento, se solicita al pulsar el botón. En Android, la lectura ordinaria utiliza los eventos de WebView. No se agregaron permisos Android innecesarios.

## Archivos

- `src/app/models/movimiento.model.ts`: interfaces y estados de lectura.
- `src/app/services/movimiento.service.ts`: permiso, eventos, validación de valores y estimación.
- `src/app/home/home.page.ts`: ciclo de vida de la escucha, errores y actualización de pantalla.
- `src/app/home/home.page.html` y `.scss`: panel responsivo de acelerómetro debajo de la ubicación.
- `package.json`: dependencia fijada a 8.0.1. El lockfile original se conserva hasta ejecutar `npm install` con acceso a npm; este paso es necesario antes de compilar.

## Instalación y compilación en Mac

Desde la raíz del proyecto (la misma carpeta que contiene `package.json`):

```bash
cd ~/Documents/Escuela/9no/ProgramacionMovilII/PerfumeStore && \
bash scripts/preparar-android.sh && \
bash scripts/generar-apk.sh
```

El primer script instala las dependencias, configura la ruta habitual del SDK si no existe `local.properties`, compila Ionic, sincroniza Capacitor y abre Android Studio. El segundo genera un APK debug desde cero, valida la integridad y la firma, comprueba que no esté marcado `testOnly`, revisa el identificador y la versión, y copia el resultado al escritorio como `PerfumeStore_Sensores_v1.1.apk`.

Se incrementó `versionCode` de 1 a 2 y `versionName` de 1.0 a 1.1, manteniendo `com.perfumestore.app`, los niveles de SDK y la configuración de conexión anteriores. Este incremento identifica la actualización, pero no confirma ni resuelve por sí solo el motivo por el que el dispositivo rechazó el APK anterior. No se debe desactivar Play Protect para instalarlo. En Android Studio, si se construye manualmente, usar Build > Generate App Bundles or APKs > Generate APKs (o el nombre equivalente de la versión instalada), no el botón Run para obtener el APK distribuible.

Instalar el APK resultante en un Android físico. Mantener Apache y MySQL activos para el inicio de sesión; la lectura del acelerómetro no necesita consultar el servidor una vez dentro de Inicio.

## Prompt de investigación e implementación

> Investiga la API oficial de Capacitor Motion e implementa la lectura del acelerómetro en mi proyecto PerfumeStore, desarrollado con Ionic, Angular y Capacitor 8. Crea un servicio independiente para obtener los valores X, Y y Z en tiempo real, incluyendo el efecto de la gravedad. Agrega controles para iniciar y detener la lectura, detectar movimiento y manejar errores. Conserva el diseño actual y no modifiques funcionalidades ajenas al sensor. Explica cómo validar su funcionamiento desde un dispositivo Android físico.

Prompt representativo acordado para esta implementación, no una transcripción literal de una consulta al proveedor.

## Validación posterior (pruebas en dispositivo pendientes)

| Prueba | Resultado esperado |
|---|---|
| Iniciar lectura | Estado activo y valores reales X, Y, Z con unidades. |
| Dejar el dispositivo en una mesa | Magnitud cercana a 9.81 m/s² y reposo aparente tras estabilizarse. |
| Inclinar y mover el teléfono | Cambios en los ejes e indicador de movimiento. |
| Detener lectura | Estado detenido y valores congelados. |
| Iniciar nuevamente y navegar a otro módulo | La lectura se detiene al salir de Inicio. |
| Dispositivo sin eventos de movimiento | Mensaje de error; no se muestran valores inventados. |
| Abrir Perfumes y capturar una foto; obtener ubicación en Inicio | Cámara y GPS mantienen su comportamiento previo. |

Grabar el video en el dispositivo físico mostrando el inicio de sesión, el apartado Acelerómetro, el cambio de los valores al mover el teléfono y la detención de la lectura. Mostrar también cámara y GPS si se desea documentar las tres capacidades. Anotar el resultado real de cada prueba y agregar el enlace al video en el documento de la actividad.

## Referencias

- Capacitor Motion: https://capacitorjs.com/docs/apis/motion
- MDN, DeviceMotionEvent: https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent

## Comprobaciones realizadas durante la preparación

Se verificó la sintaxis TypeScript de los tres archivos nuevos o modificados de lógica mediante transpilación y se ejecutaron pruebas aisladas con eventos y dependencias simulados: normalización, valores nulos, detección, limitación de refresco, permiso rechazado, retiro del listener, inicio y detención de pantalla, descarte de eventos antiguos, timeout y navegación. Estas pruebas no reemplazan una compilación Angular ni una prueba con el sensor físico. El entorno de preparación no pudo resolver el registro de npm; por ello no se regeneró el lockfile ni se construyó un APK aquí.

## Revisión del empaquetado

Se compararon los ZIP de interfaz y sensores: no había cambios en los archivos nativos de Android. La revisión actual añade el incremento de versión y los dos scripts de preparación y empaquetado. No se modifica el código del sensor, GPS, cámara, API o persistencia. Se comprobó la sintaxis de los scripts y se verificó el contenido del ZIP. La compilación real y la instalación física deben verificarse en la Mac y el celular; este entorno no cuenta con el Android SDK ni acceso a npm.

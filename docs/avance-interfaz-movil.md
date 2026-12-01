# Avance: geolocalización e interfaz móvil

## Punto de continuación
La documentación existente (`geolocalizacion.md` y `../INSTALACION_GEOLOCALIZACION.md`) establece la actividad de geolocalización para entrega. La aplicación solicita permiso, muestra latitud, longitud y precisión, y abre Google Maps. El usuario confirmó que pudo entrar a la aplicación instalada en Android; no se dispone de evidencia de que haya probado todavía GPS y rechazo de permisos.

## Ajuste de interfaz
Se sustituyeron las reglas de densidad compacta que comprimían la interfaz. La nueva composición conserva la paleta hueso, tinta y rosa y los bordes rectos de PerfumeStore. Se añadieron márgenes fluidos, tarjetas separadas, botones táctiles de al menos 48 px en las acciones principales, tipografía legible, navegación prioritaria en Home y columnas que se adaptan al ancho. El aviso de conectividad ocupa espacio propio en lugar de superponerse sobre los controles inferiores.

## Estados de carga y movimiento
Perfumes, clientes, ventas y borradores muestran esqueletos únicamente durante la carga real si no existen registros previos. Si ya hay datos, permanecen visibles con un mensaje de actualización. Clientes, ventas y borradores cuentan con estado de error y reintento; el catálogo conserva su feedback de solicitud. Home muestra un esqueleto al solicitar la primera ubicación. Las entradas y pulsaciones usan transiciones breves; se respeta `prefers-reduced-motion`. No se introducen esperas artificiales ni datos simulados.

## Evidencias pendientes en el celular
1. Abrir la versión nueva y capturar Home, Perfumes, Clientes, Ventas y Borradores en orientación vertical.
2. Consultar registros y comprobar los estados de carga (puede usarse una conexión lenta), vacío y error; verificar que la caché sigue funcionando.
3. En Home pulsar OBTENER MI UBICACIÓN, permitir ubicación, capturar latitud, longitud y precisión y abrir Google Maps.
4. Rechazar el permiso en otra prueba y documentar el mensaje.
5. Verificar cámara/galería, visor y operaciones CRUD existentes.

Las pruebas del dispositivo deben realizarse con el APK recompilado. No se presenta una captura simulada como evidencia real.

## Validación del código
Se verificó la sintaxis de las siete plantillas Angular, la compilación de los nueve archivos SCSS principales, TypeScript (`tsc --noEmit`) y el compilador Angular (`ngc --noEmit`, con plantillas estrictas). Todos terminaron correctamente. El paquete conserva sin cambios las dependencias, servicios, permisos Android y configuración de Capacitor. La compilación completa del bundle y del APK debe hacerse en macOS: las dependencias nativas del ZIP original son para ARM64 de macOS y este entorno no tiene acceso al registro npm para instalar sus equivalentes Linux.

## Regenerar e instalar
Descomprimir en una carpeta nueva o copiar los archivos modificados al repositorio existente para conservar su historial Git. En la carpeta PerfumeStore, ejecutar:

```bash
npm ci --include=optional
npm run build
npx cap sync android
npx cap open android
```

Para generar el APK, usar Android Studio o ejecutar `cd android && ./gradlew assembleDebug` con el SDK de Android configurado. Si falta la propiedad local del SDK, Android Studio la vuelve a crear al abrir el proyecto. El APK estará en `android/app/build/outputs/apk/debug/app-debug.apk` (ruta relativa a PerfumeStore).

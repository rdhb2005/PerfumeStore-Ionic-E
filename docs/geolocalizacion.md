# Geolocalización en PerfumeStore

La pantalla Home incluye una sección **Ubicación para entrega**. La función solicita permiso de ubicación, obtiene latitud, longitud y precisión, muestra los datos en pantalla y permite abrir las coordenadas en Google Maps.

## Archivos principales

- `src/app/services/geolocalizacion.service.ts`: permisos, GPS, errores y apertura del mapa.
- `src/app/home/home.page.ts`: estado de la ubicación y acciones de la interfaz.
- `src/app/home/home.page.html`: visualización de coordenadas y botones.
- `android/app/src/main/AndroidManifest.xml`: permisos `ACCESS_COARSE_LOCATION` y `ACCESS_FINE_LOCATION`.

## Prueba recomendada

1. Ejecutar en un dispositivo Android real.
2. Pulsar **OBTENER MI UBICACIÓN**.
3. Aceptar el permiso.
4. Verificar latitud, longitud y precisión.
5. Pulsar **VER EN GOOGLE MAPS**.
6. Repetir rechazando el permiso para comprobar el mensaje de error.

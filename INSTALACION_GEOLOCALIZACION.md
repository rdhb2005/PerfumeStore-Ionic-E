# Instalación de geolocalización

Después de descomprimir el proyecto:

```bash
cd ~/Documents/Escuela/9no/ProgramacionMovilII/PerfumeStore
npm ci --include=optional
npm run build
npx cap sync android
```

Para probar en navegador:

```bash
ionic serve
```

Para una evidencia real de la actividad se recomienda Android físico. En Home pulsa **OBTENER MI UBICACIÓN**, acepta el permiso y verifica latitud, longitud y precisión. Luego pulsa **VER EN GOOGLE MAPS**. Repite una prueba rechazando el permiso para comprobar el manejo de errores.

Los permisos Android ya están agregados en `android/app/src/main/AndroidManifest.xml`.

## Cambios visuales

Se corrigió la densidad excesiva en Home, Login, Perfumes, Clientes, Ventas y Borradores. Consulta `docs/avance-interfaz-movil.md` para los cambios y pruebas pendientes.

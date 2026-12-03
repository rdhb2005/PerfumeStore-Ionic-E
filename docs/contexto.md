# Aplicación dependiente del contexto

PerfumeStore 1.2. Se conservan las funciones de geolocalización, cámara, acelerómetro, caché y borradores. No se requieren plugins nuevos ni cambios de PHP/MySQL.

## Variables de contexto

- Conexión: estado real de disponibilidad de la API configurada (`EstadoConexionService`), no solo acceso general a Internet.
- Ubicación: distancia Haversine entre las coordenadas actuales y el centro de la zona guardado localmente con Preferences. Radio de 200 m; se considera válida una lectura reciente (hasta 60 segundos) y con precisión estimada de 50 m o mejor.

## Reglas

| Regla | Condición | Resultado |
| --- | --- | --- |
| 1 | API disponible y ubicación válida dentro de 200 m | Permitir crear ventas definitivas y borradores. |
| 2 | API disponible y ubicación válida fuera de 200 m | Restringir nuevas ventas; permitir consultas y borradores. |
| 3 | API no disponible o todavía no confirmada | Restringir nuevas ventas; conservar borradores y consultas con caché si existe. |

Si hay API, pero falta zona, ubicación válida o permiso, el estado es pendiente y se restringen ventas nuevas. El estado de red tiene prioridad. Las distancias y la precisión son estimaciones, no una garantía de presencia física. Las restricciones son funcionales en el cliente para esta actividad académica; no constituyen autorización segura en el backend. Editar/eliminar ventas ya registradas y sincronizar consultas conserva su comportamiento anterior.

## Implementación

`src/app/config/contexto.config.ts` contiene la configuración; `src/app/models/contexto.model.ts` define los estados; `src/app/services/reglas-contexto.ts` contiene la función pura y el cálculo de distancia. `contexto.service.ts` combina las variables, mantiene la zona local y actualiza el estado de forma reactiva con signals. Tras iniciar una lectura, renueva la posición aproximadamente cada 20 segundos si la app está visible; tras error se solicita actualización manual. Se comparte el panel entre Inicio, Ventas y Borradores. `VentaService.crear()` vuelve a consultar ubicación y conexión antes de enviar un POST, tanto para la venta directa como para convertir un borrador. No se altera la base de datos ni se simulan lecturas.

## Diagrama

Archivo `diagrama-contexto.svg` (vector, se puede abrir en el navegador e insertar en un documento).

```mermaid
flowchart TD
  A[Evaluar contexto] --> B{API disponible?}
  B -->|No| C[Regla 3: modo local]
  B -->|Sí| D{Zona y ubicación válidas?}
  D -->|No| E[Pendiente: verificar ubicación]
  D -->|Sí| F{Distancia hasta 200 m?}
  F -->|Sí| G[Regla 1: habilitar nuevas ventas]
  F -->|No| H[Regla 2: restringir nuevas ventas]
  C --> I[Permitir borradores; bloquear POST de venta]
  E --> I
  H --> I
  G --> J[Permitir POST de venta y borradores]
```

## Pruebas automatizadas

`bash scripts/probar-contexto.sh` ejecuta 10 pruebas de la función de decisión (incluye límite, falta de datos, precisión y caducidad). Las coordenadas de las pruebas unitarias son datos de prueba, no lecturas del celular.

## Evidencias en Android (pendientes de realizar)

1. Con la API disponible, inicia sesión, sincroniza para disponer de clientes/perfumes en caché. En Inicio, panel Contexto operativo, presiona ESTABLECER ZONA AQUÍ y acepta el GPS. Deben aparecer REGLA 1, VENTAS HABILITADAS y distancia cercana a 0 m. En Ventas verifica el botón REGISTRAR VENTA habilitado. No es necesario crear una venta real para la captura del botón; si se registra, usar datos de prueba.
2. Manteniendo la misma zona, desplázate a más de 250–300 m del centro, con la API aún accesible, y pulsa ACTUALIZAR CONTEXTO. Debe aparecer REGLA 2, FUERA DE ZONA. En Ventas el registro está deshabilitado; en Borradores se puede guardar localmente. Si el Wi-Fi de XAMPP no llega a esa distancia, establece la zona mientras estás a más de 250–300 m del lugar donde normalmente tienes acceso a XAMPP (se puede guardar la zona sin API), regresa a la red de XAMPP y actualiza sin redefinir la zona.
3. Si quieres repetir la prueba desde dentro de zona, vuelve al centro o establece la zona en el lugar de prueba. Desactiva Wi-Fi/datos o detén Apache (mantén la aplicación abierta). Pulsa ACTUALIZAR CONTEXTO y espera la comprobación. Debe aparecer REGLA 3, MODO LOCAL y ventas restringidas. Captura el panel y crea un borrador usando clientes y perfumes previamente almacenados en caché. Al recuperar API, la aplicación vuelve a aplicar la regla correspondiente a la ubicación.
4. Opcional: con API disponible, desactiva GPS o rechaza permiso y actualiza; no debe permitir registrar ventas hasta obtener una lectura válida.

## Uso de inteligencia artificial

Se utilizó IA para proponer las dos variables, definir las condiciones y prioridades, centralizar la lógica y diseñar el diagrama y pruebas. Ejemplo representativo de prompt: «Analiza PerfumeStore e implementa reglas de contexto con la geolocalización y disponibilidad de la API. Permite ventas nuevas dentro de zona con conexión, restrínquelas fuera y conserva borradores sin conexión. Centraliza la validación y explica las pruebas sin alterar otras funciones». Las reglas se validaron con pruebas unitarias; falta completar la evidencia de ejecución en el celular.

## Compilación en macOS desde terminal

Sobre la carpeta existente (conservar `.git` y el package-lock.json instalado):

```bash
cd ~/Documents/Escuela/9no/ProgramacionMovilII/PerfumeStore && \
bash scripts/preparar-android.sh && \
bash scripts/probar-contexto.sh && \
bash scripts/generar-apk.sh
```

El APK se copia a `~/Desktop/PerfumeStore_Contexto_v1.2.apk`. Los scripts no abren Android Studio. Para una instalación limpia, `npm install` actualiza el lockfile base si faltan dependencias anteriores.

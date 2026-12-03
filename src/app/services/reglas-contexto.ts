import { CONTEXTO_CONFIG } from '../config/contexto.config';
import type { DecisionContexto, EstadoZona, PuntoContexto, ZonaContexto } from '../models/contexto.model';

export function coordenadasValidas(punto: ZonaContexto | null | undefined): punto is ZonaContexto {
  return !!punto && Number.isFinite(punto.latitud) && Math.abs(punto.latitud) <= 90
    && Number.isFinite(punto.longitud) && Math.abs(punto.longitud) <= 180;
}

export function ubicacionVigente(punto: PuntoContexto | null, ahora: number): punto is PuntoContexto {
  if (!punto || !coordenadasValidas(punto)) return false;
  const edad = ahora - Date.parse(punto.fecha);
  return Number.isFinite(edad) && edad >= -5000 && edad <= CONTEXTO_CONFIG.vigenciaUbicacionMs;
}

// Fórmula de Haversine: distancia aproximada sobre la superficie terrestre.
export function distanciaMetros(a: ZonaContexto, b: ZonaContexto): number {
  const rad = (n: number) => n * Math.PI / 180;
  const h = Math.sin(rad(b.latitud - a.latitud) / 2) ** 2
    + Math.cos(rad(a.latitud)) * Math.cos(rad(b.latitud)) * Math.sin(rad(b.longitud - a.longitud) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

// Se prioriza la conexión; si falta información fiable no se autoriza una venta.
export function evaluarContexto(conectado: boolean, zona: ZonaContexto | null,
  ubicacion: PuntoContexto | null, ahora = Date.now()): DecisionContexto {
  let estado: EstadoZona = 'sin-configurar';
  let distancia: number | null = null;
  if (coordenadasValidas(zona)) {
    estado = 'sin-ubicacion';
    if (ubicacionVigente(ubicacion, ahora)) {
      if (!Number.isFinite(ubicacion.precision) || ubicacion.precision < 0
          || ubicacion.precision > CONTEXTO_CONFIG.precisionMaximaMetros) {
        estado = 'imprecisa';
      } else {
        distancia = distanciaMetros(zona, ubicacion);
        estado = distancia <= CONTEXTO_CONFIG.radioMetros ? 'dentro' : 'fuera';
      }
    }
  }
  const base = { zona: estado, distancia, permiteBorrador: true };
  if (!conectado) return { ...base, regla: 3, modo: 'local', permiteVenta: false,
    titulo: 'MODO LOCAL', mensaje: 'Sin conexión confirmada con la API. Usa borradores y datos en caché.' };
  if (estado === 'dentro') return { ...base, regla: 1, modo: 'ventas', permiteVenta: true,
    titulo: 'VENTAS HABILITADAS', mensaje: 'Dentro de la zona y con conexión. Puedes registrar ventas o guardar borradores.' };
  if (estado === 'fuera') return { ...base, regla: 2, modo: 'fuera-zona', permiteVenta: false,
    titulo: 'FUERA DE ZONA', mensaje: 'Puedes consultar datos y guardar borradores, pero no registrar ventas nuevas.' };
  return { ...base, regla: null, modo: 'pendiente', permiteVenta: false,
    titulo: 'CONTEXTO PENDIENTE', mensaje: estado === 'sin-configurar'
      ? 'Establece primero la zona de referencia en Inicio.' : estado === 'imprecisa'
      ? 'La precisión del GPS es insuficiente. Actualiza la ubicación en un lugar abierto.'
      : 'Obtén una ubicación reciente y concede los permisos necesarios.' };
}

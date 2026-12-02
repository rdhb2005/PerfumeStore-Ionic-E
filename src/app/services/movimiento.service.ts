import { Injectable } from '@angular/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { Motion } from '@capacitor/motion';
import type { AccelListenerEvent } from '@capacitor/motion';
import type { EjesMovimiento, LecturaMovimiento } from '../models/movimiento.model';

const UMBRAL_MOVIMIENTO = 0.8; // m/s²; indicador aproximado, no una medición de velocidad.
const INTERVALO_PANTALLA = 150; // Limita las actualizaciones de la interfaz.
const RETENCION_MOVIMIENTO = 650;

type EjesOpcionales = { x?: number | null; y?: number | null; z?: number | null };

function ejesValidos(ejes: EjesOpcionales | null | undefined): EjesMovimiento | null {
  if (!ejes) return null;
  const { x, y, z } = ejes;
  if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number' ||
      !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  return { x, y, z };
}

// Se muestran los ejes con gravedad; se utiliza la aceleración lineal o el cambio de ejes para estimar movimiento.
export function interpretarMovimiento(
  evento: AccelListenerEvent,
  anterior: EjesMovimiento | null,
): LecturaMovimiento | null {
  const ejes = ejesValidos(evento.accelerationIncludingGravity);
  if (!ejes) return null;

  const lineal = ejesValidos(evento.acceleration);
  const cambio = anterior
    ? Math.hypot(ejes.x - anterior.x, ejes.y - anterior.y, ejes.z - anterior.z)
    : null;
  const intensidad = lineal ? Math.hypot(lineal.x, lineal.y, lineal.z) : null;
  const movimiento = intensidad === null && cambio === null
    ? null
    : Math.max(intensidad ?? 0, cambio ?? 0) >= UMBRAL_MOVIMIENTO;

  return {
    ...ejes,
    magnitud: Math.hypot(ejes.x, ejes.y, ejes.z),
    intervalo: Number.isFinite(evento.interval) && evento.interval > 0 ? evento.interval : null,
    enMovimiento: movimiento,
  };
}

@Injectable({ providedIn: 'root' })
export class MovimientoService {
  async iniciar(emitir: (lectura: LecturaMovimiento) => void): Promise<PluginListenerHandle> {
    if (typeof DeviceMotionEvent === 'undefined') {
      throw new Error('Este dispositivo o navegador no admite eventos de movimiento.');
    }

    // Algunos sistemas solicitan permiso desde una acción del usuario.
    const api = DeviceMotionEvent as typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof api.requestPermission === 'function') {
      const permiso = await api.requestPermission();
      if (permiso !== 'granted') throw new Error('No se concedió el permiso de movimiento.');
    }

    let anterior: EjesMovimiento | null = null;
    let ultimaEmision = -Infinity;
    let ultimoMovimiento = -Infinity;

    // Se escucha el evento real del acelerómetro; no se generan valores de prueba.
    return Motion.addListener('accel', (evento) => {
      const lectura = interpretarMovimiento(evento, anterior);
      if (!lectura) return;
      const ahora = performance.now();
      if (lectura.enMovimiento) ultimoMovimiento = ahora;
      if (ahora - ultimaEmision < INTERVALO_PANTALLA) return;

      anterior = lectura;
      ultimaEmision = ahora;
      emitir({
        ...lectura,
        enMovimiento: ahora - ultimoMovimiento < RETENCION_MOVIMIENTO ? true : lectura.enMovimiento,
      });
    });
  }
}

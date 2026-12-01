import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Geolocation, Position } from '@capacitor/geolocation';

export interface UbicacionActual {
  latitud: number;
  longitud: number;
  precision: number;
  fecha: string;
}

export class ErrorGeolocalizacion extends Error {
  constructor(
    message: string,
    readonly tipo: 'permiso' | 'servicio' | 'timeout' | 'general',
  ) {
    super(message);
    this.name = 'ErrorGeolocalizacion';
  }
}

@Injectable({ providedIn: 'root' })
export class GeolocalizacionService {
  async obtenerUbicacion(): Promise<UbicacionActual> {
    try {
      if (Capacitor.getPlatform() === 'web') {
        const posicionWeb = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 5000,
        });
        return this.normalizar(posicionWeb);
      }

      let permisos = await Geolocation.checkPermissions();

      if (permisos.location === 'denied' && permisos.coarseLocation === 'denied') {
        throw new ErrorGeolocalizacion(
          'El permiso de ubicación está rechazado. Habilítalo desde los ajustes del dispositivo.',
          'permiso',
        );
      }

      if (permisos.location !== 'granted' && permisos.coarseLocation !== 'granted') {
        permisos = await Geolocation.requestPermissions({
          permissions: ['location', 'coarseLocation'],
        });
      }

      if (permisos.location !== 'granted' && permisos.coarseLocation !== 'granted') {
        throw new ErrorGeolocalizacion(
          'No se concedió permiso para acceder a la ubicación.',
          'permiso',
        );
      }

      const posicion = await Geolocation.getCurrentPosition({
        enableHighAccuracy: permisos.location === 'granted',
        timeout: 15000,
        maximumAge: 5000,
      });

      return this.normalizar(posicion);
    } catch (error: unknown) {
      if (error instanceof ErrorGeolocalizacion) throw error;

      const codigo = this.codigoError(error);
      if (codigo === 'OS-PLUG-GLOC-0003') {
        throw new ErrorGeolocalizacion('El permiso de ubicación fue rechazado.', 'permiso');
      }
      if (['OS-PLUG-GLOC-0007', 'OS-PLUG-GLOC-0009', 'OS-PLUG-GLOC-0017'].includes(codigo)) {
        throw new ErrorGeolocalizacion(
          'La ubicación del dispositivo está desactivada. Activa el GPS e inténtalo nuevamente.',
          'servicio',
        );
      }
      if (codigo === 'OS-PLUG-GLOC-0010') {
        throw new ErrorGeolocalizacion(
          'No fue posible obtener la ubicación a tiempo. Inténtalo nuevamente.',
          'timeout',
        );
      }

      const mensaje = error instanceof Error ? error.message : 'No fue posible obtener la ubicación.';
      throw new ErrorGeolocalizacion(mensaje, 'general');
    }
  }

  abrirEnMapa(ubicacion: UbicacionActual): void {
    const latitud = encodeURIComponent(String(ubicacion.latitud));
    const longitud = encodeURIComponent(String(ubicacion.longitud));
    window.open(`https://www.google.com/maps?q=${latitud},${longitud}`, '_blank', 'noopener,noreferrer');
  }

  private normalizar(posicion: Position): UbicacionActual {
    return {
      latitud: posicion.coords.latitude,
      longitud: posicion.coords.longitude,
      precision: posicion.coords.accuracy,
      fecha: new Date(posicion.timestamp).toISOString(),
    };
  }

  private codigoError(error: unknown): string {
    if (!error || typeof error !== 'object' || !('code' in error)) return '';
    return String((error as { code?: unknown }).code ?? '');
  }
}

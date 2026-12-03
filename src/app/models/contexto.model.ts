export interface PuntoContexto {
  latitud: number;
  longitud: number;
  precision: number;
  fecha: string;
}

export interface ZonaContexto {
  latitud: number;
  longitud: number;
}

export type EstadoZona = 'sin-configurar' | 'sin-ubicacion' | 'imprecisa' | 'dentro' | 'fuera';
export type ModoContexto = 'ventas' | 'fuera-zona' | 'local' | 'pendiente';

export interface DecisionContexto {
  regla: 1 | 2 | 3 | null;
  modo: ModoContexto;
  zona: EstadoZona;
  distancia: number | null;
  permiteVenta: boolean;
  permiteBorrador: boolean;
  titulo: string;
  mensaje: string;
}

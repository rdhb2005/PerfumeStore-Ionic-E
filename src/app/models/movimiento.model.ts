export interface EjesMovimiento {
  x: number;
  y: number;
  z: number;
}

export interface LecturaMovimiento extends EjesMovimiento {
  magnitud: number;
  intervalo: number | null;
  enMovimiento: boolean | null;
}

export type EstadoMovimiento = 'inactivo' | 'iniciando' | 'activo' | 'detenido' | 'error';

import { computed, Injectable, OnDestroy, signal } from '@angular/core';
import { CONTEXTO_CONFIG } from '../config/contexto.config';
import type { PuntoContexto, ZonaContexto } from '../models/contexto.model';
import { AlmacenamientoService } from './almacenamiento.service';
import { EstadoConexionService } from './estado-conexion.service';
import { GeolocalizacionService } from './geolocalizacion.service';
import { coordenadasValidas, evaluarContexto, ubicacionVigente } from './reglas-contexto';

@Injectable({ providedIn: 'root' })
export class ContextoService implements OnDestroy {
  private readonly zonaInterna = signal<ZonaContexto | null>(null);
  private readonly posicion = signal<PuntoContexto | null>(null);
  private readonly reloj = signal(Date.now());
  private readonly conectadoInterno = signal(false);
  private readonly ocupado = signal(false);
  private readonly aviso = signal('');
  readonly zona = this.zonaInterna.asReadonly();
  readonly ubicacion = this.posicion.asReadonly();
  readonly conectado = this.conectadoInterno.asReadonly();
  readonly actualizando = this.ocupado.asReadonly();
  readonly mensaje = this.aviso.asReadonly();
  readonly decision = computed(() => evaluarContexto(this.conectado(), this.zona(), this.ubicacion(), this.reloj()));
  private readonly carga: Promise<void>;
  private operacion: Promise<void> | null = null;
  private readonly intervalo: ReturnType<typeof setInterval>;
  private readonly suscripcion;
  private readonly alVisibilidad = () => {
    this.reloj.set(Date.now());
    if (!document.hidden && this.zona() && this.ubicacion()) void this.actualizar();
  };

  constructor(private readonly almacenamiento: AlmacenamientoService,
    private readonly conexion: EstadoConexionService,
    private readonly gps: GeolocalizacionService) {
    this.suscripcion = conexion.estado$.subscribe(estado => this.conectadoInterno.set(estado.tipo === 'conectado'));
    this.carga = this.cargarZona();
    // Se caducan las lecturas y se renuevan automáticamente tras obtener la primera posición.
    this.intervalo = setInterval(() => {
      this.reloj.set(Date.now());
      const punto = this.ubicacion();
      if (punto && this.zona() && !document.hidden && !this.actualizando()
        && Date.now() - Date.parse(punto.fecha) >= 20000) void this.actualizar();
    }, 5000);
    document.addEventListener('visibilitychange', this.alVisibilidad);
  }

  private async cargarZona(): Promise<void> {
    try {
      const zona = await this.almacenamiento.leer<ZonaContexto | null>(CONTEXTO_CONFIG.claveZona, null);
      this.zonaInterna.set(coordenadasValidas(zona) ? zona : null);
    } catch {
      this.aviso.set('No fue posible cargar la zona local. Vuelve a configurarla.');
    }
  }

  actualizar(): Promise<void> {
    if (this.operacion) return this.operacion;
    this.ocupado.set(true);
    this.operacion = this.leerContexto().finally(() => {
      this.ocupado.set(false);
      this.operacion = null;
    });
    return this.operacion;
  }

  private async leerContexto(): Promise<void> {
    await this.carga;
    this.aviso.set('');
    try {
      await Promise.all([
        this.conexion.verificarAhora(),
        this.gps.obtenerUbicacion().then(punto => this.posicion.set(punto)).catch((error: unknown) => {
          this.posicion.set(null);
          this.aviso.set(error instanceof Error ? error.message : 'No se pudo obtener la ubicación.');
        }),
      ]);
    } catch {
      this.posicion.set(null);
      this.aviso.set('No fue posible verificar el contexto.');
    } finally {
      this.reloj.set(Date.now());
    }
  }

  async fijarZonaActual(): Promise<void> {
    await this.actualizar();
    const punto = this.ubicacion();
    if (!ubicacionVigente(punto, Date.now()) || !Number.isFinite(punto.precision)
      || punto.precision < 0 || punto.precision > CONTEXTO_CONFIG.precisionMaximaMetros) {
      this.aviso.set('No se guardó la zona: se requiere una ubicación reciente con precisión de hasta 50 m.');
      return;
    }
    const zona = { latitud: punto.latitud, longitud: punto.longitud };
    try {
      await this.almacenamiento.guardar(CONTEXTO_CONFIG.claveZona, zona);
      this.zonaInterna.set(zona);
      this.aviso.set('Zona de referencia guardada en este dispositivo.');
    } catch {
      this.aviso.set('No se pudo guardar la zona de referencia.');
    }
  }

  // Se vuelve a medir antes de enviar una venta, incluso si el formulario ya estaba abierto.
  async validarNuevaVenta(): Promise<void> {
    await this.actualizar();
    const decision = evaluarContexto(this.conectado(), this.zona(), this.ubicacion());
    if (!decision.permiteVenta) throw new Error(decision.mensaje);
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalo);
    this.suscripcion.unsubscribe();
    document.removeEventListener('visibilitychange', this.alVisibilidad);
  }
}

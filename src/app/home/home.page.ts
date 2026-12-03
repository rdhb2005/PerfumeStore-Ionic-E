import { ContextoPanelComponent } from '../components/contexto-panel/contexto-panel.component';
import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonSpinner
} from '@ionic/angular';
import { ConexionService } from '../services/conexion.service';
import { EstadoConexionService, TipoEstadoConexion } from '../services/estado-conexion.service';
import { EstadoSincronizacion, SincronizacionService } from '../services/sincronizacion.service';
import { GeolocalizacionService, UbicacionActual } from '../services/geolocalizacion.service';
import type { PluginListenerHandle } from '@capacitor/core';
import type { EstadoMovimiento, LecturaMovimiento } from '../models/movimiento.model';
import { MovimientoService } from '../services/movimiento.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonSpinner,
    RouterLink,
    ContextoPanelComponent
  ],
})
export class HomePage implements OnInit, OnDestroy {
  servidor = '';
  estadoTipo: TipoEstadoConexion = 'comprobando';
  estadoTexto = 'COMPROBANDO';
  ubicacion: UbicacionActual | null = null;
  obteniendoUbicacion = false;
  mensajeUbicacion = 'Todavía no se ha obtenido una ubicación.';
  errorUbicacion = false;
  lecturaMovimiento: LecturaMovimiento | null = null;
  estadoMovimiento: EstadoMovimiento = 'inactivo';
  mensajeMovimiento = 'Inicia la lectura para consultar los datos del acelerómetro.';

  private listenerMovimiento: PluginListenerHandle | null = null;
  private sesionMovimiento = 0;
  private esperaMovimiento: ReturnType<typeof setTimeout> | null = null;

  estadoSincronizacion: EstadoSincronizacion = {
    tipo: 'pendiente',
    mensaje: 'Esperando conexión para sincronizar.',
    ultimaSincronizacion: null,
  };

  private readonly suscripciones = new Subscription();

  constructor(
    private readonly conexionService: ConexionService,
    private readonly estadoConexionService: EstadoConexionService,
    private readonly sincronizacionService: SincronizacionService,
    private readonly geolocalizacionService: GeolocalizacionService,
    private readonly cdr: ChangeDetectorRef,
    private readonly movimientoService: MovimientoService,
  ) {}

  async ngOnInit(): Promise<void> {
    this.suscripciones.add(
      this.estadoConexionService.estado$.subscribe((estado) => {
        this.estadoTipo = estado.tipo;
        this.estadoTexto = this.textoEstado(estado.tipo);
        this.cdr.markForCheck();
      }),
    );

    this.suscripciones.add(
      this.sincronizacionService.estado$.subscribe((estado) => {
        this.estadoSincronizacion = estado;
        this.cdr.markForCheck();
      }),
    );

    this.servidor = await this.conexionService.obtenerServidor();
    this.cdr.markForCheck();
  }

  ngOnDestroy(): void {
    this.suscripciones.unsubscribe();
    this.detenerMovimiento();
  }

  // Se detiene la lectura al navegar fuera de Inicio, incluso si Ionic conserva la página.
  ionViewWillLeave(): void {
    this.detenerMovimiento();
  }

  @HostListener('document:visibilitychange')
  alCambiarVisibilidad(): void {
    if (document.hidden) this.detenerMovimiento();
  }

  get leyendoMovimiento(): boolean {
    return this.estadoMovimiento === 'iniciando' || this.estadoMovimiento === 'activo';
  }

  get textoMovimiento(): string {
    switch (this.estadoMovimiento) {
      case 'iniciando': return 'ESPERANDO SENSOR';
      case 'activo': return 'ACTIVO';
      case 'detenido': return 'DETENIDO';
      case 'error': return 'NO DISPONIBLE';
      default: return 'INACTIVO';
    }
  }

  get actividadMovimiento(): string {
    if (this.lecturaMovimiento?.enMovimiento == null) return 'SIN ESTIMACIÓN';
    return this.lecturaMovimiento.enMovimiento ? 'MOVIMIENTO DETECTADO' : 'EN REPOSO APARENTE';
  }

  // Se inicia la escucha y se actualizan los datos reales del sensor en pantalla.
  async iniciarMovimiento(): Promise<void> {
    if (this.leyendoMovimiento) return;
    const sesion = ++this.sesionMovimiento;
    this.lecturaMovimiento = null;
    this.estadoMovimiento = 'iniciando';
    this.mensajeMovimiento = 'Esperando datos del acelerómetro…';
    this.cdr.markForCheck();

    try {
      const listener = await this.movimientoService.iniciar((lectura) => {
        if (sesion !== this.sesionMovimiento) return;
        this.lecturaMovimiento = lectura;
        this.estadoMovimiento = 'activo';
        this.mensajeMovimiento = 'Lectura en vivo. Mueve o inclina el dispositivo.';
        this.programarEsperaMovimiento(sesion);
        this.cdr.markForCheck();
      });
      // Si se detuvo durante la solicitud de permiso, se elimina el listener recién creado.
      if (sesion !== this.sesionMovimiento) {
        await listener.remove();
        return;
      }
      this.listenerMovimiento = listener;
      this.programarEsperaMovimiento(sesion);
    } catch (error: unknown) {
      if (sesion !== this.sesionMovimiento) return;
      this.finalizarMovimiento('error', error instanceof Error
        ? error.message : 'No fue posible iniciar el acelerómetro.');
    }
  }

  detenerMovimiento(): void {
    if (!this.leyendoMovimiento) return;
    this.finalizarMovimiento('detenido', 'Lectura detenida. Se conservan los últimos valores recibidos.');
  }

  private programarEsperaMovimiento(sesion: number): void {
    if (this.esperaMovimiento !== null) clearTimeout(this.esperaMovimiento);
    // Si no llegan datos válidos, se informa del problema en lugar de mostrar ceros ficticios.
    this.esperaMovimiento = setTimeout(() => {
      if (sesion !== this.sesionMovimiento) return;
      this.finalizarMovimiento('error', 'No se reciben datos del acelerómetro. Comprueba el sensor y vuelve a intentarlo.');
    }, 6000);
  }

  private finalizarMovimiento(estado: 'detenido' | 'error', mensaje: string): void {
    ++this.sesionMovimiento;
    if (this.esperaMovimiento !== null) clearTimeout(this.esperaMovimiento);
    this.esperaMovimiento = null;
    const listener = this.listenerMovimiento;
    this.listenerMovimiento = null;
    if (listener) void listener.remove().catch((error: unknown) => console.warn('No se pudo retirar el listener de movimiento.', error));
    this.estadoMovimiento = estado;
    this.mensajeMovimiento = mensaje;
    this.cdr.markForCheck();
  }

  async sincronizarAhora(): Promise<void> {
    await this.estadoConexionService.verificarAhora();
    await this.sincronizacionService.sincronizar();
  }


  async obtenerUbicacion(): Promise<void> {
    if (this.obteniendoUbicacion) return;

    this.obteniendoUbicacion = true;
    this.errorUbicacion = false;
    this.mensajeUbicacion = 'Solicitando permiso y obteniendo ubicación...';
    this.cdr.markForCheck();

    try {
      this.ubicacion = await this.geolocalizacionService.obtenerUbicacion();
      this.mensajeUbicacion = 'Ubicación obtenida correctamente.';
    } catch (error: unknown) {
      this.ubicacion = null;
      this.errorUbicacion = true;
      this.mensajeUbicacion = error instanceof Error
        ? error.message
        : 'No fue posible obtener la ubicación.';
    } finally {
      this.obteniendoUbicacion = false;
      this.cdr.markForCheck();
    }
  }

  abrirUbicacionEnMapa(): void {
    if (!this.ubicacion) return;
    this.geolocalizacionService.abrirEnMapa(this.ubicacion);
  }

  coordenada(valor: number): string {
    return valor.toFixed(6);
  }

  precisionTexto(): string {
    if (!this.ubicacion) return '—';
    return `${Math.round(this.ubicacion.precision)} m`;
  }

  get sincronizando(): boolean {
    return this.estadoSincronizacion.tipo === 'sincronizando';
  }

  get textoSincronizacion(): string {
    switch (this.estadoSincronizacion.tipo) {
      case 'sincronizando':
        return 'SINCRONIZANDO';
      case 'sincronizado':
        return 'SINCRONIZADO';
      case 'sin-conexion':
        return 'MODO LOCAL';
      case 'error':
        return 'ERROR DE SINCRONIZACIÓN';
      default:
        return 'PENDIENTE';
    }
  }

  get ultimaSincronizacionTexto(): string {
    const valor = this.estadoSincronizacion.ultimaSincronizacion;
    if (!valor) return 'Todavía no se ha completado una sincronización.';

    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return 'Fecha de sincronización no disponible.';

    return `Última sincronización: ${fecha.toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }

  private textoEstado(tipo: TipoEstadoConexion): string {
    switch (tipo) {
      case 'conectado':
        return 'EN LÍNEA';
      case 'sin-red':
        return 'SIN RED';
      case 'servidor-no-disponible':
        return 'API NO DISPONIBLE';
      case 'sin-configurar':
        return 'SIN CONFIGURAR';
      default:
        return 'COMPROBANDO';
    }
  }
}

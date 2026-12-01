import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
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
    RouterLink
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

import { Component, Input, inject } from '@angular/core';
import { IonButton } from '@ionic/angular';
import { CONTEXTO_CONFIG } from '../../config/contexto.config';
import { ContextoService } from '../../services/contexto.service';

@Component({
  selector: 'app-contexto-panel',
  standalone: true,
  imports: [IonButton],
  templateUrl: './contexto-panel.component.html',
  styleUrls: ['./contexto-panel.component.scss'],
})
export class ContextoPanelComponent {
  @Input() completo = false;
  readonly contexto = inject(ContextoService);
  readonly radio = CONTEXTO_CONFIG.radioMetros;
  guardando = false;

  get textoZona(): string {
    switch (this.contexto.decision().zona) {
      case 'dentro': return 'DENTRO DE ZONA';
      case 'fuera': return 'FUERA DE ZONA';
      case 'imprecisa': return 'GPS IMPRECISO';
      case 'sin-ubicacion': return 'SIN UBICACIÓN VIGENTE';
      default: return 'ZONA SIN CONFIGURAR';
    }
  }

  async fijarZona(): Promise<void> {
    if (this.guardando || this.contexto.actualizando()) return;
    if (!confirm('¿Usar tu ubicación actual como centro de la zona de venta de 200 m? Esta opción es para configurar la demostración.')) return;
    this.guardando = true;
    try { await this.contexto.fijarZonaActual(); }
    finally { this.guardando = false; }
  }
}

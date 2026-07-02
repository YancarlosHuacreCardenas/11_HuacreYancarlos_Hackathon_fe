import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-configuracion-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './configuracion-home.html',
  styleUrls: ['./configuracion-home.css'],
})
export class ConfiguracionHomeComponent {

  saved = false;

  // ── Empresa ──
  empresa = {
    nombre:   'berryControl Vivero',
    ruc:      '20600124567',
    email:    'contacto@berrycontrol.pe',
    telefono: '+51 999 583 771',
    direccion: 'Av. Los Frutales D40, Lima, Perú',
  };

  // ── Inventario ──
  inventario = {
    limiteStockCritico: 20,
    limiteStockBajo:    40,
    alertasAutomaticas: true,
    bloquearVentasSinStock: false,
  };

  // ── Pedidos ──
  pedidos = {
    prefijo:              'PED',
    diasVencimiento:      20,
    confirmacionAuto:     false,
    resumenDiario:        true,
  };

  // ── Usuarios ──
  usuarios = {
    registroActividad:    true,
    sesionExpiracion:     true,
    multiplesSesiones:    false,
  };

  // ── Apariencia ──
  apariencia = {
    modoCompacto:         false,
    animaciones:          true,
    idioma:               'Español (Perú)',
  };

  guardarCambios() {
    this.saved = true;
    setTimeout(() => this.saved = false, 3000);
  }
}

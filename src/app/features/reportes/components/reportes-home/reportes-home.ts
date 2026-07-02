import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardService, VentasMensuales, ReportesAnuales, StockCritico, PedidoPendiente } from '../../../../shared/services/dashboard.service';

interface MonthData {
  label: string;
  arandano: number;
  citrico: number;
  frutal: number;
}

interface StockAlert {
  name: string;
  category: string;
  current: number;
  min: number;
  unit: string;
  percent: number;
  colorClass: string;
  valueClass: string;
}

interface PendingOrder {
  id: string;
  client: string;
  product: string;
  deliveryDate: string;
  total: string;
  status: string;
  statusClass: string;
  dotClass: string;
  deliveryClass: string;
}

@Component({
  selector: 'app-reportes-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reportes-home.html',
  styleUrls: ['./reportes-home.css'],
})
export class ReportesHomeComponent implements OnInit {
  private dashboardService = inject(DashboardService);

  currentYear = new Date().getFullYear();
  isLoading = signal(true);
  error = signal<string | null>(null);

  // ── KPI Cards ──
  totalVentas   = 'S/ 0';
  pedidosPend   = 0;
  alertasStock  = 0;
  mejorMes      = '-';
  mejorMesVenta = 'S/ 0';

  // ── Monthly chart data ──
  maxBar = 60000;
  monthData: MonthData[] = [];
  stockAlerts: StockAlert[] = [];
  pendingOrders: PendingOrder[] = [];

  ngOnInit(): void {
    this.loadReportesData();
  }

  activeRequests = 0;

  decrementActiveRequests() {
    this.activeRequests--;
    if (this.activeRequests <= 0) {
      this.isLoading.set(false);
    }
  }

  loadReportesData(): void {
    this.isLoading.set(true);
    this.error.set(null);
    this.activeRequests = 4;

    // Cargar reportes anuales
    this.dashboardService.getReportesAnuales(this.currentYear).subscribe({
      next: (reportes: ReportesAnuales) => {
        if (reportes) {
          this.totalVentas = `S/ ${(reportes.totalVentas ?? 0).toLocaleString('es-PE', { minimumFractionDigits: 0 })}`;
          this.pedidosPend = reportes.pedidosPendientes ?? 0;
          this.alertasStock = reportes.alertasStock ?? 0;
          this.mejorMes = reportes.mejorMes || '—';
          this.mejorMesVenta = `S/ ${(reportes.mejorMesVenta ?? 0).toLocaleString('es-PE', { minimumFractionDigits: 0 })}`;
        } else {
          this.loadFallbackReportes();
        }
        this.decrementActiveRequests();
      },
      error: (err: any) => {
        console.error('Error al cargar reportes anuales:', err);
        this.error.set('Error al cargar reportes anuales');
        this.loadFallbackReportes();
        this.decrementActiveRequests();
      }
    });

    // Cargar ventas mensuales
    this.dashboardService.getVentasMensuales(this.currentYear).subscribe({
      next: (ventas: VentasMensuales[]) => {
        this.monthData = (ventas || []).map(v => ({
          label: v.mes || '',
          arandano: v.arandano ?? 0,
          citrico: v.citrico ?? 0,
          frutal: v.frutal ?? 0
        }));
        this.calculateMaxBar();
        this.decrementActiveRequests();
      },
      error: (err: any) => {
        console.error('Error al cargar ventas mensuales:', err);
        this.loadFallbackMonthData();
        this.decrementActiveRequests();
      }
    });

    // Cargar stock crítico
    this.dashboardService.getStockCritico().subscribe({
      next: (stock: StockCritico[]) => {
        this.stockAlerts = (stock || []).map(s => ({
          name: s.nombre || '',
          category: s.categoria || '',
          current: s.cantidadActual ?? 0,
          min: s.cantidadMinima || 1,
          unit: s.unidad || '',
          percent: Math.round(((s.cantidadActual ?? 0) / (s.cantidadMinima || 1)) * 100),
          colorClass: this.getStockColorClass(s.cantidadActual ?? 0, s.cantidadMinima || 1),
          valueClass: this.getStockValueClass(s.cantidadActual ?? 0, s.cantidadMinima || 1)
        }));
        this.decrementActiveRequests();
      },
      error: (err: any) => {
        console.error('Error al cargar stock crítico:', err);
        this.loadFallbackStockAlerts();
        this.decrementActiveRequests();
      }
    });

    // Cargar pedidos pendientes
    this.dashboardService.getPedidosPendientes().subscribe({
      next: (pedidos: PedidoPendiente[]) => {
        this.pendingOrders = (pedidos || []).slice(0, 3).map(p => ({
          id: `#PED-${p.orderId}`,
          client: p.cliente || '',
          product: p.producto || '',
          deliveryDate: this.formatDate(p.fechaEntrega),
          total: `S/ ${(p.total ?? 0).toLocaleString('es-PE', { minimumFractionDigits: 0 })}`,
          status: p.estado || 'Pendiente',
          statusClass: this.getStatusClass(p.estado || 'Pendiente'),
          dotClass: this.getDotClass(p.estado || 'Pendiente'),
          deliveryClass: this.getDeliveryClass(p.fechaEntrega)
        }));
        this.decrementActiveRequests();
      },
      error: (err: any) => {
        console.error('Error al cargar pedidos pendientes:', err);
        this.loadFallbackPendingOrders();
        this.decrementActiveRequests();
      }
    });
  }

  calculateMaxBar(): void {
    const values = this.monthData.flatMap(m => [m.arandano, m.citrico, m.frutal]);
    const maxValue = values.length > 0 ? Math.max(...values) : 0;
    this.maxBar = maxValue > 0 ? Math.ceil(maxValue / 10000) * 10000 : 60000;
  }

  getStockColorClass(current: number, min: number): string {
    const percent = (current / (min || 1)) * 100;
    if (percent <= 25) return 'bar-red';
    if (percent <= 50) return 'bar-orange';
    return 'bar-yellow';
  }

  getStockValueClass(current: number, min: number): string {
    const percent = (current / (min || 1)) * 100;
    if (percent <= 25) return 'val-red';
    if (percent <= 50) return 'val-orange';
    return 'val-yellow';
  }

  getStatusClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Pendiente': 'status-pending',
      'En Proceso': 'status-process',
      'Completado': 'status-done'
    };
    return statusMap[status] || 'status-pending';
  }

  getDotClass(status: string): string {
    const dotMap: { [key: string]: string } = {
      'Pendiente': 'dot-red',
      'En Proceso': 'dot-amber',
      'Completado': 'dot-green'
    };
    return dotMap[status] || 'dot-gray';
  }

  getDeliveryClass(deliveryDate: string): string {
    if (!deliveryDate) return '';
    const today = new Date();
    const delivery = new Date(deliveryDate);
    if (isNaN(delivery.getTime())) return '';
    const diffDays = Math.ceil((delivery.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 0) return 'delivery-urgent';
    if (diffDays <= 2) return 'delivery-soon';
    return '';
  }

  formatDate(dateString: string): string {
    if (!dateString) return '—';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  getBarHeight(value: number): number {
    return Math.round((value / (this.maxBar || 60000)) * 100);
  }

  // Fallback data methods
  loadFallbackReportes(): void {
    this.totalVentas = 'S/ 351,800';
    this.pedidosPend = 6;
    this.alertasStock = 8;
    this.mejorMes = 'Diciembre';
    this.mejorMesVenta = 'S/ 79,000';
  }

  loadFallbackMonthData(): void {
    this.monthData = [
      { label: 'Ene', arandano: 14000, citrico: 5000,  frutal: 3000  },
      { label: 'Feb', arandano: 11000, citrico: 4000,  frutal: 2500  },
      { label: 'Mar', arandano: 28000, citrico: 9000,  frutal: 5000  },
      { label: 'Abr', arandano: 22000, citrico: 7000,  frutal: 4000  },
      { label: 'May', arandano: 18000, citrico: 6000,  frutal: 3500  },
      { label: 'Jun', arandano: 15000, citrico: 5500,  frutal: 3000  },
      { label: 'Jul', arandano: 26000, citrico: 8000,  frutal: 4500  },
      { label: 'Ago', arandano: 24000, citrico: 9500,  frutal: 5500  },
      { label: 'Sep', arandano: 20000, citrico: 7000,  frutal: 4000  },
      { label: 'Oct', arandano: 30000, citrico: 10000, frutal: 6000  },
      { label: 'Nov', arandano: 35000, citrico: 11000, frutal: 7000  },
      { label: 'Dic', arandano: 42000, citrico: 13000, frutal: 9000  },
    ];
  }

  loadFallbackStockAlerts(): void {
    this.stockAlerts = [
      { name: 'Planta Arándano Biloxi', category: 'Venta',  current: 12, min: 50, unit: 'unid.', percent: 24, colorClass: 'bar-red',    valueClass: 'val-red'    },
      { name: 'Insecticida Cipermetrina', category: 'Insumo', current: 3,  min: 30, unit: 'L',     percent: 10, colorClass: 'bar-red',    valueClass: 'val-red'    },
      { name: 'Sustrato Turba Premium',  category: 'Insumo', current: 8,  min: 30, unit: 'sacos',  percent: 27, colorClass: 'bar-orange', valueClass: 'val-orange' },
      { name: 'Planta Limón Tahití',     category: 'Venta',  current: 24, min: 40, unit: 'unid.', percent: 60, colorClass: 'bar-yellow', valueClass: 'val-yellow' },
    ];
  }

  loadFallbackPendingOrders(): void {
    this.pendingOrders = [
      {
        id: '#PED-2847',
        client: 'Agroindustrias del Norte SAC',
        product: 'Arándano Biloxi × 200',
        deliveryDate: '27/04/2026',
        total: 'S/ 3,488',
        status: 'Pendiente',
        statusClass: 'status-pending',
        dotClass: 'dot-red',
        deliveryClass: 'delivery-urgent',
      },
      {
        id: '#PED-2846',
        client: 'Fundo Los Girasoles EIRL',
        product: 'Limón Tahití × 80',
        deliveryDate: '28/04/2026',
        total: 'S/ 1,928',
        status: 'En Proceso',
        statusClass: 'status-process',
        dotClass: 'dot-amber',
        deliveryClass: 'delivery-soon',
      },
      {
        id: '#PED-2845',
        client: 'Vivero Verde Selva SRL',
        product: 'Arándano Duke × 150',
        deliveryDate: '29/04/2026',
        total: 'S/ 2,858',
        status: 'En Proceso',
        statusClass: 'status-process',
        dotClass: 'dot-amber',
        deliveryClass: 'delivery-soon',
      },
    ];
  }
}

import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SaleRequest, SaleResponse } from '../../models/sale.model';
import { SaleService } from '../../services/sale.service';
import { SaleFormComponent } from '../sale-form/sale-form';

type StatusFilter = 'todos' | 'completada' | 'pendiente' | 'anulada';
type ModalMode    = 'create' | 'edit' | 'view' | 'delete' | null;

@Component({
  selector: 'app-sale-list',
  standalone: true,
  imports: [CommonModule, FormsModule, SaleFormComponent],
  templateUrl: './sale-list.html',
  styleUrls: ['./sale-list.css'],
})
export class SaleListComponent implements OnInit {

  sales:        SaleResponse[] = [];
  filtered:     SaleResponse[] = [];
  isLoading     = false;
  searchQuery   = '';
  activeFilter: StatusFilter = 'todos';

  currentPage = 1;
  pageSize    = 8;

  modalMode:    ModalMode = null;
  selectedSale: SaleResponse | null = null;
  selectedIds:  Set<number> = new Set();

  toasts: { id: number; msg: string; type: 'success' | 'error' }[] = [];

  readonly statusFilters: { key: StatusFilter; label: string }[] = [
    { key: 'todos',      label: 'Todos'      },
    { key: 'completada', label: 'Completada' },
    { key: 'pendiente',  label: 'Pendiente'  },
    { key: 'anulada',    label: 'Anulada'    },
  ];

  constructor(private svc: SaleService, private cdr: ChangeDetectorRef) {}

  ngOnInit() { this.load(); }

  load() {
    this.isLoading = true;
    this.svc.listar().subscribe({
      next: (data) => {
        this.sales = data;
        this.applyFilters();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.showToast('Error al cargar ventas', 'error');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  applyFilters() {
    let result = [...this.sales];
    if (this.activeFilter !== 'todos') {
      result = result.filter(s => this.normalizeStatus(s.status) === this.activeFilter);
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(s =>
        this.formatId(s.saleId).toLowerCase().includes(q) ||
        (s.customerName  ?? '').toLowerCase().includes(q) ||
        (s.employeeName  ?? '').toLowerCase().includes(q) ||
        (s.receiptType   ?? '').toLowerCase().includes(q) ||
        (s.paymentMethod ?? '').toLowerCase().includes(q) ||
        this.normalizeStatus(s.status).includes(q)
      );
    }
    this.filtered = result;
    this.currentPage = 1;
  }

  setFilter(f: StatusFilter) { this.activeFilter = f; this.applyFilters(); }

  countByStatus(s: StatusFilter) {
    if (s === 'todos') return this.sales.length;
    return this.sales.filter(x => this.normalizeStatus(x.status) === s).length;
  }

  // ── Stats ──
  get totalIngresos()    { return this.sales.reduce((a, s) => a + Number(s.totalCost ?? 0), 0); }
  get totalCompletadas() { return this.sales.filter(s => this.normalizeStatus(s.status) === 'completada').length; }
  get totalPendientes()  { return this.sales.filter(s => this.normalizeStatus(s.status) === 'pendiente').length; }
  get totalAnuladas()    { return this.sales.filter(s => this.normalizeStatus(s.status) === 'anulada').length; }

  // ── Paginación ──
  get paginated() {
    const s = (this.currentPage - 1) * this.pageSize;
    return this.filtered.slice(s, s + this.pageSize);
  }
  get totalPages()  { return Math.max(1, Math.ceil(this.filtered.length / this.pageSize)); }
  get pageNumbers() { return Array.from({ length: this.totalPages }, (_, i) => i + 1); }
  get pageInfo() {
    if (this.filtered.length === 0) return 'Sin resultados';
    const s = (this.currentPage - 1) * this.pageSize + 1;
    const e = Math.min(this.currentPage * this.pageSize, this.filtered.length);
    return `Mostrando ${s}–${e} de ${this.filtered.length}`;
  }
  goToPage(p: number) { this.currentPage = p; }

  // ── Selección ──
  toggleSelect(id: number) {
    this.selectedIds.has(id) ? this.selectedIds.delete(id) : this.selectedIds.add(id);
  }
  toggleAll(checked: boolean) {
    if (checked) this.paginated.forEach(s => this.selectedIds.add(s.saleId));
    else         this.paginated.forEach(s => this.selectedIds.delete(s.saleId));
  }
  get allSelected() {
    return this.paginated.length > 0 && this.paginated.every(s => this.selectedIds.has(s.saleId));
  }

  // ── Modals ──
  openCreate()                { this.selectedSale = null; this.modalMode = 'create'; }
  openView(s: SaleResponse)   { this.selectedSale = s;    this.modalMode = 'view';   }
  openEdit(s: SaleResponse)   { this.selectedSale = s;    this.modalMode = 'edit';   }
  openDelete(s: SaleResponse) { this.selectedSale = s;    this.modalMode = 'delete'; }
  closeModal()                { this.modalMode = null; this.selectedSale = null; }

  onSave(payload: SaleRequest) {
    if (this.modalMode === 'edit' && this.selectedSale?.saleId) {
      this.svc.actualizar(this.selectedSale.saleId, payload).subscribe({
        next: () => { this.showToast('Venta actualizada', 'success'); this.load(); this.closeModal(); },
        error: () => this.showToast('Error al actualizar venta', 'error'),
      });
    } else {
      this.svc.guardar(payload).subscribe({
        next: () => { this.showToast('Venta registrada', 'success'); this.load(); this.closeModal(); },
        error: () => this.showToast('Error al registrar venta', 'error'),
      });
    }
  }

  onDelete() {
    if (!this.selectedSale?.saleId) return;
    this.svc.eliminar(this.selectedSale.saleId).subscribe({
      next: () => { this.showToast('Venta eliminada', 'success'); this.load(); this.closeModal(); },
      error: () => this.showToast('Error al eliminar venta', 'error'),
    });
  }

  // ── Helpers ──
  formatId(id?: number) {
    return id ? `#VTA-${String(id).padStart(3, '0')}` : '—';
  }
  formatDate(d?: string) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  formatCurrency(v?: number) {
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(v ?? 0));
  }
  getInitial(name?: string) { return (name ?? '?').charAt(0).toUpperCase(); }

  // Normaliza cualquier variante del backend a los valores internos del frontend
  private normalizeStatus(s?: string): string {
    const v = (s ?? '').toLowerCase().trim();
    if (v.startsWith('complet')) return 'completada';
    if (v.startsWith('pend'))    return 'pendiente';
    if (v.startsWith('anul') || v.startsWith('cancel')) return 'anulada';
    return v || 'completada';
  }

  statusClass(s?: string) {
    switch (this.normalizeStatus(s)) {
      case 'completada': return 'status-done';
      case 'pendiente':  return 'status-pending';
      case 'anulada':    return 'status-cancelled';
      default:           return 'status-done';
    }
  }

  statusLabel(s?: string) {
    switch (this.normalizeStatus(s)) {
      case 'completada': return 'Completada';
      case 'pendiente':  return 'Pendiente';
      case 'anulada':    return 'Anulada';
      default:           return 'Completada';
    }
  }

  dotClass(s?: string) {
    switch (this.normalizeStatus(s)) {
      case 'completada': return 'dot-green';
      case 'pendiente':  return 'dot-amber';
      case 'anulada':    return 'dot-red';
      default:           return 'dot-green';
    }
  }
  receiptIcon(r?: string) { return r?.toLowerCase() === 'factura' ? '🧾' : '🎫'; }
  paymentIcon(p?: string) {
    switch (p?.toLowerCase()) {
      case 'tarjeta':       return '💳';
      case 'transferencia': return '🏦';
      case 'yape':
      case 'plin':          return '📱';
      default:              return '💵';
    }
  }

  showToast(msg: string, type: 'success' | 'error') {
    const id = Date.now();
    this.toasts.push({ id, msg, type });
    setTimeout(() => { this.toasts = this.toasts.filter(t => t.id !== id); }, 3000);
  }
}

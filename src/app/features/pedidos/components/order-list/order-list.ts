import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderRequest, OrderResponse } from '../../models/order.model';
import { OrderService } from '../../services/order.service';
import { OrderFormComponent } from '../order-form/order-form';

type StatusFilter = 'todos' | 'pendiente' | 'en proceso' | 'enviado' | 'entregado' | 'cancelado';
type ModalMode = 'create' | 'edit' | 'view' | 'delete' | null;

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [CommonModule, FormsModule, OrderFormComponent],
  templateUrl: './order-list.html',
  styleUrls: ['./order-list.css'],
})
export class OrderListComponent implements OnInit {

  orders:       OrderResponse[] = [];
  filtered:     OrderResponse[] = [];
  isLoading     = false;
  searchQuery   = '';
  activeFilter: StatusFilter = 'todos';

  currentPage = 1;
  pageSize    = 8;

  modalMode:     ModalMode = null;
  selectedOrder: OrderResponse | null = null;
  selectedIds:   Set<number> = new Set();

  toasts: { id: number; msg: string; type: 'success' | 'error' }[] = [];

  readonly statusFilters: { key: StatusFilter; label: string }[] = [
    { key: 'todos',      label: 'Todos'      },
    { key: 'pendiente',  label: 'Pendiente'  },
    { key: 'enviado', label: 'En Proceso' },
    { key: 'entregado',    label: 'Enviado'    },
    { key: 'cancelado',  label: 'Cancelado'  },
  ];

  constructor(private svc: OrderService, private cdr: ChangeDetectorRef) {}

  ngOnInit() { this.load(); }

  load() {
    this.isLoading = true;
    this.svc.listar().subscribe({
      next: (data) => {
        this.orders = data;
        this.applyFilters();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.showToast('Error al cargar pedidos', 'error');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  applyFilters() {
    let result = [...this.orders];
    if (this.activeFilter !== 'todos') {
      result = result.filter(o => (o.status ?? '').toLowerCase() === this.activeFilter);
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(o =>
        this.formatId(o.orderId).toLowerCase().includes(q) ||
        this.getCustomerName(o).toLowerCase().includes(q) ||
        this.getEmployeeName(o).toLowerCase().includes(q) ||
        (o.notes ?? '').toLowerCase().includes(q) ||
        (o.status ?? '').toLowerCase().includes(q)
      );
    }
    this.filtered = result;
    this.currentPage = 1;
  }

  setFilter(f: StatusFilter) { this.activeFilter = f; this.applyFilters(); }

  countByStatus(s: StatusFilter) {
    if (s === 'todos') return this.orders.length;
    return this.orders.filter(o => (o.status ?? '').toLowerCase() === s).length;
  }

  get totalPendientes() {
    return this.countByStatus('pendiente');
  }

  get totalCompletadas() {
    return this.countByStatus('entregado');
  }

  get totalIngresos() {
    return this.orders.reduce((sum, o) => sum + (o.totalEstimated ?? 0), 0);
  }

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
    if (checked) this.paginated.forEach(o => this.selectedIds.add(o.orderId!));
    else         this.paginated.forEach(o => this.selectedIds.delete(o.orderId!));
  }
  get allSelected() {
    return this.paginated.length > 0 && this.paginated.every(o => this.selectedIds.has(o.orderId!));
  }

  openCreate()                      { this.selectedOrder = null; this.modalMode = 'create'; }
  openView(o: OrderResponse)        { this.selectedOrder = o;    this.modalMode = 'view';   }
  openEdit(o: OrderResponse)        { this.selectedOrder = o;    this.modalMode = 'edit';   }
  openDelete(o: OrderResponse)      { this.selectedOrder = o;    this.modalMode = 'delete'; }
  closeModal()                      { this.modalMode = null; this.selectedOrder = null; }

  onSave(payload: OrderRequest) {
    if (this.modalMode === 'edit' && this.selectedOrder?.orderId) {
      this.svc.actualizar(this.selectedOrder.orderId, payload).subscribe({
        next: () => { this.showToast('Pedido actualizado', 'success'); this.load(); this.closeModal(); },
        error: () => this.showToast('Error al actualizar pedido', 'error'),
      });
    } else {
      this.svc.guardar(payload).subscribe({
        next: () => { this.showToast('Pedido creado', 'success'); this.load(); this.closeModal(); },
        error: () => this.showToast('Error al crear pedido', 'error'),
      });
    }
  }

  onDelete() {
    if (!this.selectedOrder?.orderId) return;
    this.svc.eliminar(this.selectedOrder.orderId).subscribe({
      next: () => { this.showToast('Pedido cancelado', 'success'); this.load(); this.closeModal(); },
      error: () => this.showToast('Error al cancelar pedido', 'error'),
    });
  }

  onRestore() {
    if (!this.selectedOrder?.orderId) return;
    this.svc.restaurar(this.selectedOrder.orderId).subscribe({
      next: () => { this.showToast('Pedido restaurado', 'success'); this.load(); this.closeModal(); },
      error: () => this.showToast('Error al restaurar pedido', 'error'),
    });
  }

  // ── Helpers ──
  formatId(id?: number) { return id ? `#PED-${String(id).padStart(4, '0')}` : '—'; }

  getCustomerName(o: OrderResponse): string {
    return o.customerName ?? `Cliente #${o.idCustomer}`;
  }
  getCustomerInitial(o: OrderResponse): string {
    return (o.customerName ?? '?').charAt(0).toUpperCase();
  }
  getEmployeeName(o: OrderResponse): string {
    return o.employeeName ?? `Empleado #${o.employeeId}`;
  }

  formatDate(d?: string) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  formatCurrency(v?: number) {
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(v ?? 0);
  }

  isDeliveryUrgent(d?: string) {
    if (!d) return false;
    const diff = new Date(d).getTime() - Date.now();
    return diff >= 0 && diff < 3 * 86400000;
  }
  isDeliveryOverdue(d?: string) {
    if (!d) return false;
    return new Date(d).getTime() < Date.now();
  }

  statusClass(s?: string) {
    switch (s?.toLowerCase()) {
      case 'pendiente':  return 'status-pending';
      case 'en proceso': return 'status-process';
      case 'enviado':    return 'status-sent';
      case 'entregado':  return 'status-done';
      case 'cancelado':  return 'status-cancelled';
      default:           return 'status-pending';
    }
  }

  dotClass(s?: string) {
    switch (s?.toLowerCase()) {
      case 'pendiente':  return 'dot-amber';
      case 'en proceso': return 'dot-blue';
      case 'enviado':    return 'dot-indigo';
      case 'entregado':  return 'dot-green';
      case 'cancelado':  return 'dot-red';
      default:           return 'dot-gray';
    }
  }

  showToast(msg: string, type: 'success' | 'error') {
    const id = Date.now();
    this.toasts.push({ id, msg, type });
    setTimeout(() => { this.toasts = this.toasts.filter(t => t.id !== id); }, 3000);
  }
}

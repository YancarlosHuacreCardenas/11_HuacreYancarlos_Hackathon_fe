import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StockMovement, StockMovementRequest } from '../../models/stock-movement.model';
import { StockMovementService } from '../../services/stock-movement.service';

// Catalog Imports
import { Employee } from '../../../../shared/interfaces/employee.interface';
import { ProductSale } from '../../../productsale/models/productsale.model';
import { ProductSupply } from '../../../insumos/models/product-supply.model';
import { SaleResponse } from '../../../ventas/models/sale.model';
import { Purchase } from '../../../compras/models/purchase.model';
import { ProductionBatch } from '../../../produccion/models/production.model';

import { EmployeeService } from '../../../../shared/services/employee.service';
import { ProductSaleService } from '../../../productsale/services/productsale.service';
import { ProductSupplyService } from '../../../insumos/services/product-supply.service';
import { SaleService } from '../../../ventas/services/sale.service';
import { PurchaseService } from '../../../compras/services/purchase.service';
import { ProductionBatchService } from '../../../produccion/services/production-batch.service';

@Component({
  selector: 'app-movimientos-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './movimientos-list.html',
  styleUrls: ['./movimientos-list.css']
})
export class MovimientosListComponent implements OnInit {

  movements: StockMovement[] = [];
  filteredMovements: StockMovement[] = [];
  isLoading = false;

  // Catalog Data for Selects
  employees: Employee[] = [];
  productsSale: ProductSale[] = [];
  productSupplies: ProductSupply[] = [];
  sales: SaleResponse[] = [];
  purchases: Purchase[] = [];
  batches: ProductionBatch[] = [];

  // Filtros
  searchQuery = '';
  filterTipo = '';   // 'ENTRADA' | 'SALIDA' | ''

  // Paginación
  currentPage = 1;
  pageSize = 8;

  // Modal
  modalMode: 'create' | 'edit' | 'view' | 'delete' | 'restore' | null = null;
  selectedMovement: StockMovement | null = null;

  // Formulario
  formMovementType = 'ENTRADA';
  formMovementReason = '';
  formQuantity: number = 1;
  formComments = '';
  formMovementDate = '';
  formEmployeeId: number | null = null;
  formSaleId: number | null = null;
  formBatchId: number | null = null;
  formProductsSaleId: number | null = null;
  formProductId: number | null = null;
  formIdPurchase: number | null = null;

  errors: { [key: string]: string } = {};

  // Toasts
  toasts: { id: number; msg: string; type: 'success' | 'error' }[] = [];

  constructor(
    private service: StockMovementService,
    private employeeService: EmployeeService,
    private productSaleService: ProductSaleService,
    private productSupplyService: ProductSupplyService,
    private saleService: SaleService,
    private purchaseService: PurchaseService,
    private batchService: ProductionBatchService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadMovements();
    this.loadCatalogData();
  }

  loadCatalogData(): void {
    this.employeeService.listar('ACTIVO').subscribe({
      next: (data) => {
        this.employees = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading employees:', err)
    });

    this.productSaleService.listar().subscribe({
      next: (data) => {
        this.productsSale = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading products sale:', err)
    });

    this.productSupplyService.listarActivos().subscribe({
      next: (data) => {
        this.productSupplies = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading product supplies:', err)
    });

    this.saleService.listar().subscribe({
      next: (data) => {
        this.sales = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading sales:', err)
    });

    this.purchaseService.listar().subscribe({
      next: (data) => {
        this.purchases = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading purchases:', err)
    });

    this.batchService.listar().subscribe({
      next: (data) => {
        this.batches = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading production batches:', err)
    });
  }

  loadMovements(): void {
    this.isLoading = true;
    this.service.listar().subscribe({
      next: (data) => {
        this.movements = data;
        this.applyFilters();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar movimientos:', err);
        this.showToast('Error al cargar los movimientos de stock', 'error');
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ── Estadísticas ──────────────────────────────────────────────────────────
  get stats() {
    const total = this.movements.length;
    const entradas = this.movements.filter(m => m.movementType?.toUpperCase() === 'ENTRADA').length;
    const salidas = this.movements.filter(m => m.movementType?.toUpperCase() === 'SALIDA').length;
    const totalUnidades = this.movements.reduce((sum, m) => sum + (Number(m.quantity) || 0), 0);
    return { total, entradas, salidas, totalUnidades };
  }

  // ── Filtros y búsqueda ────────────────────────────────────────────────────
  applyFilters(): void {
    this.filteredMovements = this.movements.filter(m => {
      const matchSearch =
        !this.searchQuery ||
        m.movementReason?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        m.comments?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        m.employeeName?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        m.productSaleName?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        m.productSupplyName?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        String(m.movement || '').includes(this.searchQuery);

      const matchTipo =
        !this.filterTipo || m.movementType?.toUpperCase() === this.filterTipo;

      return matchSearch && matchTipo;
    });
    this.currentPage = 1;
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.applyFilters();
  }

  onFilterTipoChange(): void {
    this.applyFilters();
  }

  // ── Paginación ────────────────────────────────────────────────────────────
  get paginatedMovements(): StockMovement[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredMovements.slice(start, start + this.pageSize);
  }

  get pageNumbers(): number[] {
    const total = Math.ceil(this.filteredMovements.length / this.pageSize);
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  get pageInfo(): string {
    if (this.filteredMovements.length === 0) return 'Sin resultados';
    const start = (this.currentPage - 1) * this.pageSize + 1;
    const end = Math.min(this.currentPage * this.pageSize, this.filteredMovements.length);
    return `Mostrando ${start}–${end} de ${this.filteredMovements.length}`;
  }

  goToPage(page: number): void {
    this.currentPage = page;
  }

  // ── Modales ───────────────────────────────────────────────────────────────
  openCreate(): void {
    this.selectedMovement = null;
    this.resetForm();
    this.modalMode = 'create';
  }

  openView(m: StockMovement): void {
    this.selectedMovement = m;
    this.modalMode = 'view';
  }

  openEdit(m: StockMovement): void {
    this.selectedMovement = m;
    this.formMovementType = m.movementType || 'ENTRADA';
    this.formMovementReason = m.movementReason || '';
    this.formQuantity = Number(m.quantity) || 1;
    this.formComments = m.comments || '';
    this.formMovementDate = m.movementDate ? m.movementDate.substring(0, 16) : '';
    this.formEmployeeId = m.employeeId || null;
    this.formSaleId = m.saleId || null;
    this.formBatchId = m.batchId || null;
    this.formProductsSaleId = m.productsSaleId || null;
    this.formProductId = m.productId || null;
    this.formIdPurchase = m.idPurchase || null;
    this.modalMode = 'edit';
  }

  openDelete(m: StockMovement): void {
    this.selectedMovement = m;
    this.modalMode = 'delete';
  }

  openRestore(m: StockMovement): void {
    this.selectedMovement = m;
    this.modalMode = 'restore';
  }

  closeModal(): void {
    this.modalMode = null;
    this.selectedMovement = null;
    this.errors = {};
  }

  resetForm(): void {
    this.errors = {};
    this.formMovementType = 'ENTRADA';
    this.formMovementReason = '';
    this.formQuantity = 1;
    this.formComments = '';
    const now = new Date();
    this.formMovementDate = now.toISOString().substring(0, 16);
    this.formEmployeeId = null;
    this.formSaleId = null;
    this.formBatchId = null;
    this.formProductsSaleId = null;
    this.formProductId = null;
    this.formIdPurchase = null;
  }

  // ── CRUD ──────────────────────────────────────────────────────────────────
  validate(): boolean {
    this.errors = {};

    const reason = this.formMovementReason?.trim();
    if (!reason) {
      this.errors['movementReason'] = 'El motivo es requerido';
    } else if (reason.length < 3 || reason.length > 100) {
      this.errors['movementReason'] = 'El motivo debe tener entre 3 y 100 caracteres';
    }

    const comments = this.formComments?.trim();
    if (!comments) {
      this.errors['comments'] = 'Los comentarios son requeridos';
    } else if (comments.length < 3 || comments.length > 500) {
      this.errors['comments'] = 'Los comentarios deben tener entre 3 y 500 caracteres';
    }

    if (!this.formQuantity || this.formQuantity <= 0) {
      this.errors['quantity'] = 'La cantidad debe ser mayor a 0';
    }

    if (!this.formEmployeeId) {
      this.errors['employeeId'] = 'Debe indicar un empleado responsable';
    }

    if (!this.formProductsSaleId && !this.formProductId) {
      this.errors['product'] = 'Debe indicar al menos un producto afectado (ID Producto Venta o ID Insumo)';
    }

    return Object.keys(this.errors).length === 0;
  }

  onSave(): void {
    if (!this.validate()) {
      this.showToast('Completa los campos obligatorios correctamente', 'error');
      return;
    }

    const request: StockMovementRequest = {
      movementType: this.formMovementType,
      movementReason: this.formMovementReason,
      quantity: this.formQuantity,
      comments: this.formComments,
      movementDate: this.formMovementDate ? this.formMovementDate + ':00' : undefined,
      employeeId: this.formEmployeeId || undefined,
      saleId: this.formSaleId || undefined,
      batchId: this.formBatchId || undefined,
      productsSaleId: this.formProductsSaleId || undefined,
      productId: this.formProductId || undefined,
      idPurchase: this.formIdPurchase || undefined
    };

    if (this.modalMode === 'edit' && this.selectedMovement?.movement) {
      this.service.actualizar(this.selectedMovement.movement, request).subscribe({
        next: () => {
          this.showToast('Movimiento actualizado correctamente', 'success');
          this.loadMovements();
          this.closeModal();
        },
        error: (err) => {
          console.error(err);
          this.showToast(err.error?.message || 'Error al actualizar el movimiento', 'error');
        }
      });
    } else {
      this.service.guardar(request).subscribe({
        next: () => {
          this.showToast('Movimiento registrado correctamente', 'success');
          this.loadMovements();
          this.closeModal();
        },
        error: (err) => {
          console.error(err);
          this.showToast(err.error?.message || 'Error al registrar el movimiento', 'error');
        }
      });
    }
  }

  onDelete(): void {
    if (!this.selectedMovement?.movement) return;
    this.service.eliminar(this.selectedMovement.movement).subscribe({
      next: () => {
        this.showToast('Movimiento eliminado correctamente', 'success');
        this.loadMovements();
        this.closeModal();
      },
      error: (err) => {
        console.error(err);
        this.showToast('Error al eliminar el movimiento', 'error');
      }
    });
  }

  onRestore(): void {
    if (!this.selectedMovement?.movement) return;
    this.service.restaurar(this.selectedMovement.movement).subscribe({
      next: () => {
        this.showToast('Movimiento restaurado correctamente', 'success');
        this.loadMovements();
        this.closeModal();
      },
      error: (err) => {
        console.error(err);
        this.showToast('Error al restaurar el movimiento', 'error');
      }
    });
  }

  // ── Helpers visuales ──────────────────────────────────────────────────────
  getProductName(m: StockMovement): string {
    return m.productSaleName || m.productSupplyName || '—';
  }

  getMovementCode(m: StockMovement): string {
    return `#MOV-${String(m.movement || 0).padStart(4, '0')}`;
  }

  getTypeBadgeClass(type?: string): string {
    if (!type) return 'badge-gray';
    return type.toUpperCase() === 'ENTRADA' ? 'badge-green' : 'badge-red';
  }

  getTypeIcon(type?: string): string {
    return type?.toUpperCase() === 'ENTRADA' ? '↑' : '↓';
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  formatDateTime(dateStr?: string): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString('es-PE', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  showToast(msg: string, type: 'success' | 'error'): void {
    const id = Date.now();
    this.toasts.push({ id, msg, type });
    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== id);
    }, 3500);
  }
}

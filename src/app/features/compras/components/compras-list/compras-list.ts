import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Purchase, PurchaseDetail } from '../../models/purchase.model';
import { PurchaseService } from '../../services/purchase.service';
import { SupplierService } from '../../../suppliers/services/supplier.service';
import { ProductSupplyService } from '../../../insumos/services/product-supply.service';
import { Supplier } from '../../../suppliers/models/supplier.model';
import { ProductSupply } from '../../../insumos/models/product-supply.model';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-compras-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './compras-list.html',
  styleUrls: ['./compras-list.css']
})
export class ComprasListComponent implements OnInit {
  private purchaseService = inject(PurchaseService);
  private supplierService = inject(SupplierService);
  private productSupplyService = inject(ProductSupplyService);
  private authService = inject(AuthService);

  // Estados reactivos
  purchases = signal<Purchase[]>([]);
  suppliers = signal<Supplier[]>([]);
  products = signal<ProductSupply[]>([]);
  filteredPurchases = signal<Purchase[]>([]);
  isLoading = signal<boolean>(false);
  isSaving = signal<boolean>(false);
  toasts = signal<{ id: number; msg: string; type: 'success' | 'error' }[]>([]);

  // Filtros y Búsqueda
  searchQuery = '';
  statusFilter = 'Todos';

  // Modal
  modalMode: 'create' | 'edit' | 'delete' | 'view' | null = null;
  selectedPurchase: Purchase | null = null;

  // Variables del formulario
  formSupplierId: number | null = null;
  formProductId: number | null = null;
  formAmount = 1;
  formUnitPrice = 0.0;
  formUnit = 'kg';
  formDatePurchases = '';
  formDeliveryDate = '';
  formStatus = 'PENDIENTE';
  formNotes = '';

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.supplierService.listar(true).subscribe({
      next: (sups) => {
        this.suppliers.set(sups || []);
        this.loadProductsAndPurchases();
      },
      error: (err) => {
        console.error('Error al cargar proveedores:', err);
        this.showToast('Error de red al cargar proveedores.', 'error');
        this.suppliers.set([]);
        this.loadProductsAndPurchases();
      }
    });
  }

  loadProductsAndPurchases(): void {
    this.productSupplyService.listar().subscribe({
      next: (prods) => {
        this.products.set(prods || []);
        this.loadPurchases();
      },
      error: (err) => {
        console.error('Error al cargar productos insumo:', err);
        this.showToast('Error de red al cargar insumos.', 'error');
        this.products.set([]);
        this.loadPurchases();
      }
    });
  }

  loadPurchases(): void {
    this.purchaseService.listar().subscribe({
      next: (data) => {
        this.purchases.set(data || []);
        this.applyFilters();
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error al listar compras del backend:', err);
        this.showToast('Error de conexión con el backend de compras.', 'error');
        this.purchases.set([]);
        this.applyFilters();
        this.isLoading.set(false);
      }
    });
  }

  // Estadísticas Calculadas para el Panel Superior
  get stats() {
    const list = this.purchases();
    const total = list.length;
    const pendientes = list.filter((p) => p.status === 'PENDIENTE').length;
    const enProceso = list.filter((p) => p.status === 'EN PROCESO').length;
    const totalInvertido = list.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
    return { total, pendientes, enProceso, totalInvertido };
  }

  // Buscadores y filtros locales
  applyFilters(): void {
    let result = this.purchases();

    // Filtro por Estado
    if (this.statusFilter !== 'Todos') {
      const matchStatus = this.statusFilter.toUpperCase() === 'ENTREGADO' ? 'COMPLETADO' : this.statusFilter.toUpperCase();
      result = result.filter((p) => p.status === matchStatus);
    }

    // Filtro de búsqueda textual (Proveedor, Insumo, N° Compra)
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase().trim();
      result = result.filter((p) => {
        const docNum = `#COM-00${p.idPurchase || ''}`;
        const supName = p.supplier?.companyName?.toLowerCase() || '';
        const prodName = p.details?.[0]?.product?.productName?.toLowerCase() || '';
        return supName.includes(query) || prodName.includes(query) || docNum.includes(query);
      });
    }

    this.filteredPurchases.set(result);
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.applyFilters();
  }

  onFilterChange(status: string): void {
    this.statusFilter = status;
    this.applyFilters();
  }

  // Acciones sobre el modal
  openCreate(): void {
    this.selectedPurchase = null;
    this.modalMode = 'create';

    // Reseteamos campos
    this.formSupplierId = null;
    this.formProductId = null;
    this.formAmount = 1;
    this.formUnitPrice = 0.0;
    this.formUnit = 'kg';
    
    // Fechas por defecto
    const today = new Date();
    this.formDatePurchases = today.toISOString().substring(0, 10);
    
    const delivery = new Date();
    delivery.setDate(today.getDate() + 10);
    this.formDeliveryDate = delivery.toISOString().substring(0, 10);
    
    this.formStatus = 'PENDIENTE';
    this.formNotes = '';
  }

  openView(p: Purchase): void {
    this.selectedPurchase = p;
    this.modalMode = 'view';
  }

  openEdit(p: Purchase): void {
    this.selectedPurchase = p;
    this.modalMode = 'edit';

    this.formSupplierId = p.supplier?.supplierId || null;
    this.formProductId = p.details?.[0]?.product?.productId || null;
    this.formAmount = p.details?.[0]?.amountProduct || 1;
    this.formUnitPrice = p.details?.[0]?.unitPrice || 0.0;
    this.formUnit = p.details?.[0]?.product?.unitMeasurement || 'kg';
    this.formDatePurchases = p.datePurchases ? p.datePurchases.substring(0, 10) : '';
    this.formDeliveryDate = p.deliveryDate || '';
    this.formStatus = p.status || 'PENDIENTE';
    this.formNotes = p.notes || '';
  }

  openDelete(p: Purchase): void {
    this.selectedPurchase = p;
    this.modalMode = 'delete';
  }

  closeModal(): void {
    this.modalMode = null;
    this.selectedPurchase = null;
    this.isSaving.set(false);
  }

  // Autofill al cambiar de insumo
  onProductChange(prodId: number): void {
    const prod = this.products().find((p) => p.productId === Number(prodId));
    if (prod) {
      this.formUnitPrice = prod.price;
      this.formUnit = prod.unitMeasurement;

      // Autoseleccionar un proveedor lógico que provea esta categoría para acelerar el registro
      const categoryId = prod.category?.categoryId;
      if (categoryId && !this.formSupplierId) {
        // Buscamos un proveedor con la misma categoría
        const logicSup = this.suppliers().find((s) => s.category?.categoryId === categoryId);
        if (logicSup) {
          this.formSupplierId = logicSup.supplierId || null;
        }
      }
    }
  }

  // Guardar / Actualizar compra
  onSave(): void {
    if (!this.formSupplierId || !this.formProductId || !this.formAmount || !this.formUnitPrice) {
      this.showToast('Por favor completa todos los campos requeridos.', 'error');
      return;
    }

    if (this.formAmount <= 0 || this.formUnitPrice <= 0) {
      this.showToast('La cantidad y el precio deben ser mayores a cero.', 'error');
      return;
    }

    const dCompra = new Date(this.formDatePurchases);
    const dEntrega = new Date(this.formDeliveryDate);
    if (dEntrega < dCompra) {
      this.showToast('La fecha de entrega no puede ser anterior a la fecha de compra.', 'error');
      return;
    }

    if (this.formNotes && this.formNotes.trim().length > 0 && this.formNotes.trim().length < 30) {
      this.showToast('Las notas deben tener al menos 30 caracteres.', 'error');
      return;
    }

    if (this.isSaving()) return;
    this.isSaving.set(true);

    const selectedSup = this.suppliers().find((s) => s.supplierId === Number(this.formSupplierId));
    const selectedProd = this.products().find((p) => p.productId === Number(this.formProductId));

    if (!selectedSup || !selectedProd) {
      this.showToast('Proveedor o insumo no válido.', 'error');
      return;
    }

    const user = this.authService.getUser();
    const loggedEmployee = {
      employeeId: user?.employeeId || 1,
      name: user?.name || 'María',
      lastName: user?.lastName || 'Alvarado',
      email: user?.email || 'maria.alvarado@berrycontrol.pe',
      role: user?.role || { roleId: 1, roleName: 'Administrador', status: 'ACTIVO', description: 'Control total' }
    };

    // Detalle de la compra
    const detail: PurchaseDetail = {
      product: selectedProd,
      amountProduct: this.formAmount,
      unitPrice: this.formUnitPrice,
      totalCost: this.formAmount * this.formUnitPrice
    };

    const purchaseData: Purchase = {
      supplier: selectedSup,
      employee: loggedEmployee,
      datePurchases: this.formDatePurchases + 'T10:00:00',
      status: this.formStatus,
      totalAmount: this.formAmount * this.formUnitPrice,
      notes: this.formNotes,
      deliveryDate: this.formDeliveryDate,
      details: [detail]
    };

    if (this.modalMode === 'edit' && this.selectedPurchase) {
      purchaseData.idPurchase = this.selectedPurchase.idPurchase;
      this.purchaseService.actualizar(this.selectedPurchase.idPurchase!, purchaseData).subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.showToast('Orden de compra actualizada correctamente.', 'success');
          this.loadPurchases();
          this.closeModal();
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error al actualizar en backend:', err);
          this.showToast('Error al actualizar la orden de compra.', 'error');
        }
      });
    } else {
      this.purchaseService.guardar(purchaseData).subscribe({
        next: (res) => {
          this.isSaving.set(false);
          this.showToast('Orden de compra registrada correctamente.', 'success');
          this.loadPurchases();
          this.closeModal();
        },
        error: (err) => {
          this.isSaving.set(false);
          console.error('Error al registrar en backend:', err);
          this.showToast('Error al registrar la orden de compra.', 'error');
        }
      });
    }
  }

  // Cancelar compra (Eliminación lógica)
  onCancelPurchase(): void {
    if (!this.selectedPurchase) return;
    this.purchaseService.eliminarLogico(this.selectedPurchase.idPurchase!).subscribe({
      next: (res) => {
        this.showToast('Orden de compra eliminada correctamente.', 'success');
        this.loadPurchases();
        this.closeModal();
      },
      error: (err) => {
        console.error(err);
        this.showToast('Error al eliminar la orden de compra.', 'error');
      }
    });
  }

  // Helpers visuales
  getInsumoName(p: Purchase): string {
    return p.details?.[0]?.product?.productName || '—';
  }

  getCantidadLabel(p: Purchase): string {
    const detail = p.details?.[0];
    if (!detail) return '—';
    return `${detail.amountProduct} ${detail.product?.unitMeasurement || 'unid'}`;
  }

  getStatusBadgeClass(status?: string): string {
    if (!status) return 'badge-gray';
    switch (status.toUpperCase()) {
      case 'COMPLETADO':
      case 'ENTREGADO':
        return 'badge-green';
      case 'EN PROCESO':
        return 'badge-blue';
      case 'PENDIENTE':
        return 'badge-amber';
      case 'CANCELADO':
        return 'badge-red';
      default:
        return 'badge-gray';
    }
  }

  getStatusLabel(status?: string): string {
    if (!status) return '—';
    if (status.toUpperCase() === 'COMPLETADO') return 'Entregado';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '—';
    const cleanDate = dateStr.split('T')[0];
    const parts = cleanDate.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return cleanDate;
  }

  showToast(msg: string, type: 'success' | 'error'): void {
    const id = Date.now();
    this.toasts.update((val) => [...val, { id, msg, type }]);
    setTimeout(() => {
      this.toasts.update((val) => val.filter((t) => t.id !== id));
    }, 3000);
  }
}

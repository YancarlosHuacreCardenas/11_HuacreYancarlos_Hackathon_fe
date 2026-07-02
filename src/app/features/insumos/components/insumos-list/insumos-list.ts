import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductSupply, CATEGORY_MAP, MIN_STOCK_MAP, CATEGORY_SUPPLIER_MAP } from '../../models/product-supply.model';
import { InsumosFormComponent } from '../insumos-form/insumos-form';
import { ProductSupplyService } from '../../services/product-supply.service';

@Component({
  selector: 'app-insumos-list',
  standalone: true,
  imports: [CommonModule, FormsModule, InsumosFormComponent],
  templateUrl: './insumos-list.html',
  styleUrls: ['./insumos-list.css']
})
export class InsumosListComponent implements OnInit {

  products: ProductSupply[] = [];
  filteredProducts: ProductSupply[] = [];
  isLoading = false;
  
  // Filters
  searchQuery = '';
  filterCategoria = '';
  filterEstado = 'activos'; // 'activos', 'inactivos', 'todos'
  
  // Pagination
  currentPage = 1;
  pageSize = 5;

  // Modals state
  modalMode: 'create' | 'edit' | 'view' | 'delete' | 'restore' | null = null;
  selectedProduct: ProductSupply | null = null;
  
  // Alerts list for the banner
  stockAlerts: { name: string, stock: number, min: number, unit: string, type: 'bajo' | 'agotado' }[] = [];
  
  // Toast notifications
  toasts: { id: number, msg: string, type: 'success' | 'error' }[] = [];

  constructor(
    private service: ProductSupplyService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading = true;
    
    // Fetch data based on the filter status (active vs inactive)
    const request = this.filterEstado === 'activos' 
      ? this.service.listarActivos() 
      : (this.filterEstado === 'inactivos' ? this.service.listarInactivos() : this.service.listar());

    request.subscribe({
      next: (data) => {
        this.products = data;
        this.applyLocalFilters();
        this.calculateAlerts();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading product supplies:', err);
        this.showToast('Error al cargar la lista de insumos', 'error');
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Real-time calculated statistics
  get stats() {
    let activeItems = this.products.filter(p => !p.deletedAt);
    
    // Stock metrics
    const bajoStockCount = activeItems.filter(p => {
      const minStock = MIN_STOCK_MAP[p.category?.categoryId] || 0;
      return p.availableStock > 0 && p.availableStock < minStock;
    }).length;

    const agotadoCount = activeItems.filter(p => p.availableStock === 0).length;

    // Total valuation: Sum of (price * stock)
    const totalValuation = activeItems.reduce((sum, p) => {
      const pVal = Number(p.price || 0) * Number(p.availableStock || 0);
      return sum + pVal;
    }, 0);

    return {
      total: activeItems.length,
      bajoStock: bajoStockCount,
      agotados: agotadoCount,
      valuation: totalValuation
    };
  }

  // Stock Alerts Banner calculation
  calculateAlerts(): void {
    let activeItems = this.products.filter(p => !p.deletedAt);
    const alerts: typeof this.stockAlerts = [];

    activeItems.forEach(p => {
      const min = MIN_STOCK_MAP[p.category?.categoryId] || 0;
      if (p.availableStock === 0) {
        alerts.push({
          name: p.productName,
          stock: 0,
          min: min,
          unit: p.unitMeasurement,
          type: 'agotado'
        });
      } else if (p.availableStock < min) {
        alerts.push({
          name: p.productName,
          stock: p.availableStock,
          min: min,
          unit: p.unitMeasurement,
          type: 'bajo'
        });
      }
    });
    
    this.stockAlerts = alerts.slice(0, 3); // Display top 3 alerts
  }

  // Pagination helper
  get paginatedProducts(): ProductSupply[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredProducts.slice(start, start + this.pageSize);
  }

  get pageNumbers(): number[] {
    const totalPages = Math.ceil(this.filteredProducts.length / this.pageSize);
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  get pageInfo(): string {
    if (this.filteredProducts.length === 0) return 'No hay resultados que mostrar';
    const start = (this.currentPage - 1) * this.pageSize + 1;
    const end = Math.min(this.currentPage * this.pageSize, this.filteredProducts.length);
    return `Mostrando ${start}-${end} de ${this.filteredProducts.length} resultados`;
  }

  // Filter application
  applyLocalFilters(): void {
    this.filteredProducts = this.products.filter(p => {
      // 1. Search Query
      const code = this.getProductCode(p);
      const matchesSearch = 
        p.productName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(this.searchQuery.toLowerCase())) ||
        code.toLowerCase().includes(this.searchQuery.toLowerCase());
      
      // 2. Category Filter
      const matchesCategory = !this.filterCategoria || p.category?.categoryId?.toString() === this.filterCategoria;

      return matchesSearch && matchesCategory;
    });
    this.currentPage = 1;
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.applyLocalFilters();
  }

  onFilterCategoryChange(): void {
    this.applyLocalFilters();
  }

  onFilterStatusChange(): void {
    this.loadProducts(); // Fetch list from backend depending on status
  }

  goToPage(page: number): void {
    this.currentPage = page;
  }

  // Modals operations
  openCreate(): void {
    this.selectedProduct = null;
    this.modalMode = 'create';
  }

  openView(id?: number): void {
    if (id === undefined) return;
    this.selectedProduct = this.products.find(p => p.productId === id) || null;
    this.modalMode = 'view';
  }

  openEdit(id?: number): void {
    if (id === undefined) return;
    this.selectedProduct = this.products.find(p => p.productId === id) || null;
    this.modalMode = 'edit';
  }

  openDelete(id?: number): void {
    if (id === undefined) return;
    this.selectedProduct = this.products.find(p => p.productId === id) || null;
    this.modalMode = 'delete';
  }

  openRestore(id?: number): void {
    if (id === undefined) return;
    this.selectedProduct = this.products.find(p => p.productId === id) || null;
    this.modalMode = 'restore';
  }

  closeModal(): void {
    this.modalMode = null;
    this.selectedProduct = null;
  }

  onSaveProduct(formData: ProductSupply): void {
    if (this.modalMode === 'edit' && this.selectedProduct) {
      this.service.actualizar(this.selectedProduct.productId!, formData).subscribe({
        next: () => {
          this.showToast('Insumo actualizado correctamente', 'success');
          this.loadProducts();
          this.closeModal();
        },
        error: (err) => {
          console.error('Error updating product supply:', err);
          this.showToast('Error al actualizar el insumo', 'error');
        }
      });
    } else {
      this.service.guardar(formData).subscribe({
        next: () => {
          this.showToast('Insumo registrado con éxito', 'success');
          this.loadProducts();
          this.closeModal();
        },
        error: (err) => {
          console.error('Error creating product supply:', err);
          this.showToast('Error al registrar el insumo', 'error');
        }
      });
    }
  }

  onDeleteProduct(): void {
    if (this.selectedProduct) {
      this.service.eliminarLogico(this.selectedProduct.productId!).subscribe({
        next: () => {
          this.showToast('Insumo inactivado correctamente', 'success');
          this.loadProducts();
          this.closeModal();
        },
        error: (err) => {
          console.error('Error inactivating product supply:', err);
          this.showToast('Error al inactivar el insumo', 'error');
        }
      });
    }
  }

  onRestoreProduct(): void {
    if (this.selectedProduct) {
      this.service.restaurar(this.selectedProduct.productId!).subscribe({
        next: () => {
          this.showToast('Insumo restaurado correctamente', 'success');
          this.loadProducts();
          this.closeModal();
        },
        error: (err) => {
          console.error('Error restoring product supply:', err);
          this.showToast('Error al restaurar el insumo', 'error');
        }
      });
    }
  }

  // Model-to-UI translators
  getCategoryName(p: ProductSupply): string {
    return p.category?.categoryName || CATEGORY_MAP[p.category?.categoryId] || 'Desconocido';
  }

  getProductCode(p: ProductSupply): string {
    const categoryPrefixes: { [key: number]: string } = {
      1: 'SEM',
      2: 'FER',
      3: 'HER',
      4: 'INS',
      5: 'SUS',
      6: 'ENV'
    };
    const prefix = categoryPrefixes[p.category?.categoryId] || 'INS';
    const idStr = String(p.productId || 1).padStart(3, '0');
    return `${prefix}-${idStr}`;
  }

  getSupplierName(p: ProductSupply): string {
    return CATEGORY_SUPPLIER_MAP[p.category?.categoryId] || 'Proveedor Local';
  }

  getCategoryColor(p: ProductSupply): string {
    const name = this.getCategoryName(p);
    const colors: { [key: string]: string } = {
      'Semillas':      'badge-green',
      'Fertilizantes': 'badge-amber',
      'Herramientas':  'badge-blue',
      'Insecticidas':  'badge-pink',
      'Sustratos':     'badge-purple',
      'Envases':       'badge-cyan',
    };
    return colors[name] || 'badge-gray';
  }

  // Dynamic state helpers for visual progress bars and status indicators
  getStockState(p: ProductSupply): 'bajo' | 'agotado' | 'normal' {
    if (p.availableStock === 0) return 'agotado';
    const min = MIN_STOCK_MAP[p.category?.categoryId] || 0;
    if (p.availableStock < min) return 'bajo';
    return 'normal';
  }

  getStockPercent(p: ProductSupply): number {
    const min = MIN_STOCK_MAP[p.category?.categoryId] || 50;
    const pct = (p.availableStock / min) * 100;
    return Math.min(Math.max(pct, 5), 100); // Between 5% and 100% for visual aesthetics
  }

  getStockColor(p: ProductSupply): string {
    const state = this.getStockState(p);
    if (state === 'agotado') return '#ef4444'; // Red
    if (state === 'bajo') return '#f59e0b'; // Amber
    return '#10b981'; // Green
  }

  getStatusLabel(p: ProductSupply): string {
    if (p.deletedAt) return 'Inactivo';
    const state = this.getStockState(p);
    if (state === 'agotado') return 'Agotado';
    if (state === 'bajo') return 'Bajo Stock';
    return 'Activo';
  }

  getStatusClass(p: ProductSupply): string {
    if (p.deletedAt) return 'status-inactive';
    const state = this.getStockState(p);
    if (state === 'agotado') return 'status-exhausted';
    if (state === 'bajo') return 'status-low';
    return 'status-active';
  }

  showToast(msg: string, type: 'success' | 'error'): void {
    const id = Date.now();
    this.toasts.push({ id, msg, type });
    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== id);
    }, 3000);
  }
}

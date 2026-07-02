import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Models
import { ProductionBatch, ProductionStage } from '../../models/production.model';
import { Employee } from '../../../../shared/interfaces/employee.interface';
import { OrderDetail } from '../../../pedidos/models/order.model';
import { ProductSale } from '../../../productsale/models/productsale.model';

// Services
import { ProductionBatchService } from '../../services/production-batch.service';
import { ProductionStageService } from '../../services/production-stage.service';
import { OrderDetailService } from '../../services/order-detail.service';
import { ProductSaleService } from '../../../productsale/services/productsale.service';
import { EmployeeService } from '../../../../shared/services/employee.service';

@Component({
  selector: 'app-produccion-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './produccion-list.html',
  styleUrls: ['./produccion-list.css']
})
export class ProduccionListComponent implements OnInit {
  // Navigation tabs
  activeTab: 'batches' | 'stages' = 'batches';
  
  // Data lists
  batches: ProductionBatch[] = [];
  filteredBatches: ProductionBatch[] = [];
  stages: ProductionStage[] = [];
  filteredStages: ProductionStage[] = [];
  
  // Related catalog/selection data
  employees: Employee[] = [];
  orderDetails: OrderDetail[] = [];
  productsSale: ProductSale[] = [];

  // UI state
  isLoading = false;
  searchQuery = '';
  filterStatus = 'all'; // all, PENDIENTE, EN PROCESO, COMPLETADO
  filterStageName = ''; // filter by stage name
  
  // Pagination
  currentPage = 1;
  pageSize = 5;

  // Modals & Toast State
  modalMode: 'createBatch' | 'editBatch' | 'deleteBatch' | 'createStage' | 'editStage' | 'deleteStage' | null = null;
  selectedBatch: ProductionBatch | null = null;
  selectedStage: ProductionStage | null = null;
  toasts: { id: number, msg: string, type: 'success' | 'error' }[] = [];
  isSaving = false;

  // Forms Binding State
  batchForm = {
    idOrderDetail: 0,
    productsSaleId: 0,
    employeeId: 0,
    quantityInitial: 1,
    startDate: '',
    estimatedReadyDate: '',
    status: 'PENDIENTE',
    observations: ''
  };

  stageForm = {
    batchId: 0,
    stageName: 'Germinación',
    quantityIn: 1,
    quantityLost: 0,
    startDate: '',
    endDate: '',
    employeeId: 0,
    observations: ''
  };

  errors: { [key: string]: string } = {};

  constructor(
    private batchService: ProductionBatchService,
    private stageService: ProductionStageService,
    private orderDetailService: OrderDetailService,
    private productSaleService: ProductSaleService,
    private employeeService: EmployeeService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadCatalogData();
    this.loadBatches();
    this.loadStages();
  }

  // Load select option catalogs
  loadCatalogData() {
    // 1. Employees
    this.employeeService.listar('ACTIVO').subscribe({
      next: (data) => {
        this.employees = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading employees:', err)
    });

    // 2. Order details
    this.orderDetailService.listar().subscribe({
      next: (data) => {
        this.orderDetails = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading order details:', err)
    });

    // 3. Product sale
    this.productSaleService.listar().subscribe({
      next: (data) => {
        this.productsSale = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading products for sale:', err)
    });
  }

  loadBatches() {
    this.isLoading = true;
    this.batchService.listar().subscribe({
      next: (data) => {
        this.batches = data;
        this.applyFilters();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading production batches:', err);
        this.showToast('Error al cargar lotes de producción', 'error');
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadStages() {
    this.isLoading = true;
    this.stageService.listar().subscribe({
      next: (data) => {
        this.stages = data;
        this.applyFilters();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading production stages:', err);
        this.showToast('Error al cargar etapas de producción', 'error');
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  applyFilters() {
    if (this.activeTab === 'batches') {
      this.filteredBatches = this.batches.filter(b => {
        const prodName = b.productSale?.productName?.toLowerCase() || '';
        const observations = b.observations?.toLowerCase() || '';
        const employeeName = `${b.employee?.name} ${b.employee?.lastName}`.toLowerCase();
        
        const matchesSearch = prodName.includes(this.searchQuery.toLowerCase()) || 
                            observations.includes(this.searchQuery.toLowerCase()) ||
                            employeeName.includes(this.searchQuery.toLowerCase()) ||
                            b.batchId?.toString().includes(this.searchQuery);

        const matchesStatus = this.filterStatus === 'all' || b.status === this.filterStatus;

        return matchesSearch && matchesStatus;
      });
    } else {
      this.filteredStages = this.stages.filter(s => {
        const stageName = s.stageName?.toLowerCase() || '';
        const observations = s.observations?.toLowerCase() || '';
        const employeeName = `${s.employee?.name} ${s.employee?.lastName}`.toLowerCase();
        const batchProdName = s.productionBatch?.productSale?.productName?.toLowerCase() || '';

        const matchesSearch = stageName.includes(this.searchQuery.toLowerCase()) || 
                            observations.includes(this.searchQuery.toLowerCase()) ||
                            employeeName.includes(this.searchQuery.toLowerCase()) ||
                            batchProdName.includes(this.searchQuery.toLowerCase()) ||
                            s.stageId?.toString().includes(this.searchQuery);

        const matchesStageName = !this.filterStageName || s.stageName === this.filterStageName;

        return matchesSearch && matchesStageName;
      });
    }
    this.currentPage = 1;
  }

  onTabChange(tab: 'batches' | 'stages') {
    this.activeTab = tab;
    this.searchQuery = '';
    this.filterStatus = 'all';
    this.filterStageName = '';
    this.applyFilters();
  }

  onSearch(query: string) {
    this.searchQuery = query;
    this.applyFilters();
  }

  onFilterStatusChange() {
    this.applyFilters();
  }

  onFilterStageChange() {
    this.applyFilters();
  }

  // Stats computed properties
  get batchStats() {
    return {
      total: this.batches.length,
      pendiente: this.batches.filter(b => b.status === 'PENDIENTE').length,
      enProceso: this.batches.filter(b => b.status === 'EN PROCESO').length,
      completado: this.batches.filter(b => b.status === 'COMPLETADO').length,
      totalPlantas: this.batches.reduce((sum, b) => sum + (b.quantityInitial || 0), 0)
    };
  }

  get stageStats() {
    const totalLost = this.stages.reduce((sum, s) => sum + (s.quantityLost || 0), 0);
    const totalIn = this.stages.reduce((sum, s) => sum + (s.quantityIn || 0), 0);
    const lossPercentage = totalIn > 0 ? (totalLost / totalIn) * 100 : 0;
    
    return {
      total: this.stages.length,
      totalEntrada: totalIn,
      totalPerdidas: totalLost,
      porcentajePerdida: lossPercentage.toFixed(1) + '%'
    };
  }

  // Pagination logic
  get paginatedBatches() {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredBatches.slice(start, start + this.pageSize);
  }

  get paginatedStages() {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredStages.slice(start, start + this.pageSize);
  }

  get pageNumbers() {
    const totalItems = this.activeTab === 'batches' ? this.filteredBatches.length : this.filteredStages.length;
    const totalPages = Math.ceil(totalItems / this.pageSize);
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  goToPage(page: number) {
    this.currentPage = page;
  }

  // Modals Actions
  openCreateBatch() {
    this.modalMode = 'createBatch';
    this.selectedBatch = null;
    
    // Set default dates to today
    const today = new Date().toISOString().substring(0, 10);
    
    this.batchForm = {
      idOrderDetail: this.orderDetails.length > 0 ? (this.orderDetails[0].idOrderDetail || 0) : 0,
      productsSaleId: this.productsSale.length > 0 ? (this.productsSale[0].productsSaleId || 0) : 0,
      employeeId: this.employees.length > 0 ? (this.employees[0].employeeId || 0) : 0,
      quantityInitial: 1,
      startDate: today,
      estimatedReadyDate: today,
      status: 'PENDIENTE',
      observations: ''
    };
    this.errors = {};
  }

  openEditBatch(batch: ProductionBatch) {
    this.modalMode = 'editBatch';
    this.selectedBatch = batch;
    this.batchForm = {
      idOrderDetail: batch.orderDetail?.idOrderDetail || 0,
      productsSaleId: batch.productSale?.productsSaleId || 0,
      employeeId: batch.employee?.employeeId || 0,
      quantityInitial: batch.quantityInitial,
      startDate: batch.startDate || '',
      estimatedReadyDate: batch.estimatedReadyDate || '',
      status: batch.status || 'PENDIENTE',
      observations: batch.observations || ''
    };
    this.errors = {};
  }

  openDeleteBatch(batch: ProductionBatch) {
    this.modalMode = 'deleteBatch';
    this.selectedBatch = batch;
  }

  openCreateStage() {
    this.modalMode = 'createStage';
    this.selectedStage = null;
    
    const today = new Date().toISOString().substring(0, 10);

    this.stageForm = {
      batchId: this.batches.length > 0 ? (this.batches[0].batchId || 0) : 0,
      stageName: 'Germinación',
      quantityIn: 1,
      quantityLost: 0,
      startDate: today,
      endDate: today,
      employeeId: this.employees.length > 0 ? (this.employees[0].employeeId || 0) : 0,
      observations: ''
    };
    this.errors = {};
  }

  openEditStage(stage: ProductionStage) {
    this.modalMode = 'editStage';
    this.selectedStage = stage;
    this.stageForm = {
      batchId: stage.productionBatch?.batchId || 0,
      stageName: stage.stageName || 'Germinación',
      quantityIn: stage.quantityIn,
      quantityLost: stage.quantityLost,
      startDate: stage.startDate || '',
      endDate: stage.endDate || '',
      employeeId: stage.employee?.employeeId || 0,
      observations: stage.observations || ''
    };
    this.errors = {};
  }

  openDeleteStage(stage: ProductionStage) {
    this.modalMode = 'deleteStage';
    this.selectedStage = stage;
  }

  closeModal() {
    this.modalMode = null;
    this.selectedBatch = null;
    this.selectedStage = null;
    this.errors = {};
    this.isSaving = false;
  }

  // Validations
  validateBatch(): boolean {
    this.errors = {};
    if (!this.batchForm.idOrderDetail) this.errors['idOrderDetail'] = 'Debe seleccionar un detalle de pedido';
    if (!this.batchForm.productsSaleId) this.errors['productsSaleId'] = 'Debe seleccionar un producto';
    if (!this.batchForm.employeeId) this.errors['employeeId'] = 'Debe asignar un responsable';
    if (this.batchForm.quantityInitial <= 0) this.errors['quantityInitial'] = 'La cantidad inicial debe ser mayor que 0';
    if (!this.batchForm.startDate) this.errors['startDate'] = 'La fecha de inicio es requerida';
    if (!this.batchForm.estimatedReadyDate) this.errors['estimatedReadyDate'] = 'La fecha estimada es requerida';
    if (!this.batchForm.observations.trim()) this.errors['observations'] = 'Debe ingresar observaciones';
    return Object.keys(this.errors).length === 0;
  }

  validateStage(): boolean {
    this.errors = {};
    if (!this.stageForm.batchId) this.errors['batchId'] = 'Debe seleccionar un lote de producción';
    if (!this.stageForm.stageName.trim()) this.errors['stageName'] = 'El nombre de etapa es requerido';
    if (!this.stageForm.employeeId) this.errors['employeeId'] = 'Debe asignar un responsable';
    if (this.stageForm.quantityIn <= 0) this.errors['quantityIn'] = 'La cantidad de entrada debe ser mayor que 0';
    if (this.stageForm.quantityLost < 0) this.errors['quantityLost'] = 'La cantidad de pérdida no puede ser negativa';
    if (this.stageForm.quantityLost > this.stageForm.quantityIn) this.errors['quantityLost'] = 'La pérdida no puede superar la entrada';
    if (!this.stageForm.startDate) this.errors['startDate'] = 'La fecha de inicio es requerida';
    if (!this.stageForm.endDate) this.errors['endDate'] = 'La fecha de fin es requerida';
    if (!this.stageForm.observations.trim()) this.errors['observations'] = 'Debe ingresar observaciones';
    return Object.keys(this.errors).length === 0;
  }

  // Saving Forms
  saveBatch() {
    if (!this.validateBatch()) return;
    this.isSaving = true;

    // Build the request payload matching the model exactly
    const payload: ProductionBatch = {
      orderDetail: { idOrderDetail: Number(this.batchForm.idOrderDetail) } as OrderDetail,
      productSale: { productsSaleId: Number(this.batchForm.productsSaleId) } as ProductSale,
      employee: { employeeId: Number(this.batchForm.employeeId) } as Employee,
      quantityInitial: Number(this.batchForm.quantityInitial),
      startDate: this.batchForm.startDate,
      estimatedReadyDate: this.batchForm.estimatedReadyDate,
      status: this.batchForm.status,
      observations: this.batchForm.observations
    };

    if (this.modalMode === 'editBatch' && this.selectedBatch) {
      this.batchService.actualizar(this.selectedBatch.batchId!, payload).subscribe({
        next: () => {
          this.loadBatches();
          this.closeModal();
          this.showToast('Lote de producción actualizado con éxito', 'success');
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showToast('Error al actualizar el lote de producción', 'error');
        }
      });
    } else {
      this.batchService.guardar(payload).subscribe({
        next: () => {
          this.loadBatches();
          this.closeModal();
          this.showToast('Lote de producción registrado con éxito', 'success');
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showToast('Error al registrar el lote de producción', 'error');
        }
      });
    }
  }

  saveStage() {
    if (!this.validateStage()) return;
    this.isSaving = true;

    const payload: ProductionStage = {
      productionBatch: { batchId: Number(this.stageForm.batchId) } as ProductionBatch,
      stageName: this.stageForm.stageName,
      quantityIn: Number(this.stageForm.quantityIn),
      quantityLost: Number(this.stageForm.quantityLost),
      startDate: this.stageForm.startDate,
      endDate: this.stageForm.endDate,
      employee: { employeeId: Number(this.stageForm.employeeId) } as Employee,
      observations: this.stageForm.observations
    };

    if (this.modalMode === 'editStage' && this.selectedStage) {
      this.stageService.actualizar(this.selectedStage.stageId!, payload).subscribe({
        next: () => {
          this.loadStages();
          this.closeModal();
          this.showToast('Etapa de producción actualizada con éxito', 'success');
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showToast('Error al actualizar la etapa de producción', 'error');
        }
      });
    } else {
      this.stageService.guardar(payload).subscribe({
        next: () => {
          this.loadStages();
          this.closeModal();
          this.showToast('Etapa de producción registrada con éxito', 'success');
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showToast('Error al registrar la etapa de producción', 'error');
        }
      });
    }
  }

  deleteBatch() {
    if (this.selectedBatch) {
      this.isSaving = true;
      this.batchService.eliminar(this.selectedBatch.batchId!).subscribe({
        next: () => {
          this.loadBatches();
          this.closeModal();
          this.showToast('Lote de producción eliminado físicamente', 'success');
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showToast('Error al eliminar lote: posiblemente referenciado por etapas', 'error');
        }
      });
    }
  }

  deleteStage() {
    if (this.selectedStage) {
      this.isSaving = true;
      this.stageService.eliminar(this.selectedStage.stageId!).subscribe({
        next: () => {
          this.loadStages();
          this.closeModal();
          this.showToast('Etapa de producción eliminada con éxito', 'success');
        },
        error: (err) => {
          this.isSaving = false;
          console.error(err);
          this.showToast('Error al eliminar la etapa de producción', 'error');
        }
      });
    }
  }

  // Auxiliary UI Helpers
  getBadgeClass(status?: string): string {
    if (!status) return 'badge-gray';
    switch (status.toUpperCase()) {
      case 'COMPLETADO': return 'badge-green';
      case 'EN PROCESO': return 'badge-purple';
      case 'PENDIENTE': return 'badge-amber';
      default: return 'badge-gray';
    }
  }

  getAvatarColor(id?: number): string {
    const colors = ['purple', 'blue', 'green', 'amber', 'pink'];
    return colors[(id || 0) % colors.length];
  }

  getInitials(name?: string, lastName?: string): string {
    const n = name ? name[0] : '';
    const l = lastName ? lastName[0] : '';
    return (n + l).toUpperCase() || 'OP';
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  }

  showToast(msg: string, type: 'success' | 'error') {
    const id = Date.now();
    this.toasts.push({ id, msg, type });
    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== id);
    }, 3000);
  }
}

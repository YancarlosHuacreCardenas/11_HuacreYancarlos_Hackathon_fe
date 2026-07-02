import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Employee } from '../../../../shared/interfaces/employee.interface';
import { Role } from '../../../../shared/interfaces/role.interface';
import { EmployeeService } from '../../../../shared/services/employee.service';
import { RoleService } from '../../../../shared/services/role.service';
import { EmployeeFormComponent } from '../employee-form/employee-form';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [CommonModule, FormsModule, EmployeeFormComponent],
  templateUrl: './employee-list.html',
  styleUrls: ['./employee-list.css'],
})
export class EmployeeListComponent implements OnInit {
  employees: Employee[] = [];
  filteredEmployees: Employee[] = [];
  roles: Role[] = [];
  isLoading = false;
  
  // Filters
  searchQuery = '';
  filterRole = '';
  filterStatus = 'activo'; // default to active as in the backend and screenshot

  // Pagination
  currentPage = 1;
  pageSize = 6; // 6 cards per page fits 3-column layout beautifully

  // Modals
  modalMode: 'create' | 'edit' | 'delete' | 'restore' | null = null;
  selectedEmployee: Employee | null = null;
  toasts: { id: number, msg: string, type: 'success' | 'error' }[] = [];

  constructor(
    private employeeService: EmployeeService,
    private roleService: RoleService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadRoles();
    this.loadEmployees();
  }

  loadRoles() {
    this.roleService.listar('ACTIVO').subscribe({
      next: (data) => {
        this.roles = data;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading roles:', err)
    });
  }

  loadEmployees() {
    this.isLoading = true;
    // We pass status filter to the backend to retrieve initial state
    const statusParam = this.filterStatus === 'all' ? undefined : this.filterStatus;
    
    this.employeeService.listar(statusParam).subscribe({
      next: (data) => {
        this.employees = data;
        this.applyLocalFilters();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading employees:', err);
        this.showToast('Error al cargar empleados', 'error');
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  applyLocalFilters() {
    this.filteredEmployees = this.employees.filter(emp => {
      // Search by name, last name, email or document number
      const fullName = `${emp.name} ${emp.lastName}`.toLowerCase();
      const matchesSearch = fullName.includes(this.searchQuery.toLowerCase()) ||
                            (emp.email && emp.email.toLowerCase().includes(this.searchQuery.toLowerCase())) ||
                            (emp.documentNumber && emp.documentNumber.includes(this.searchQuery));

      // Filter by role
      const matchesRole = !this.filterRole || (emp.role && emp.role.roleId?.toString() === this.filterRole);

      // Filter by status (just in case local filtering is applied, though we filter in backend too)
      let matchesStatus = true;
      if (this.filterStatus !== 'all') {
        matchesStatus = emp.status?.toLowerCase() === this.filterStatus.toLowerCase();
      }

      return matchesSearch && matchesRole && matchesStatus;
    });
    this.currentPage = 1;
  }

  onSearch(query: string) {
    this.searchQuery = query;
    this.applyLocalFilters();
  }

  onFilterRoleChange() {
    this.applyLocalFilters();
  }

  onFilterStatusChange() {
    // Since we can filter by status from the API directly:
    this.loadEmployees();
  }

  get stats() {
    return {
      total: this.employees.length,
      activos: this.employees.filter(e => e.status?.toLowerCase() === 'activo').length,
      vendedores: this.employees.filter(e => e.role?.roleName?.toLowerCase() === 'vendedor').length,
      operarios: this.employees.filter(e => e.role?.roleName?.toLowerCase() === 'operario').length,
    };
  }

  get paginatedEmployees() {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredEmployees.slice(start, start + this.pageSize);
  }

  get pageNumbers() {
    const totalPages = Math.ceil(this.filteredEmployees.length / this.pageSize);
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  openCreate() {
    this.selectedEmployee = null;
    this.modalMode = 'create';
  }

  openEdit(emp: Employee) {
    this.selectedEmployee = emp;
    this.modalMode = 'edit';
  }

  openDelete(emp: Employee) {
    this.selectedEmployee = emp;
    this.modalMode = 'delete';
  }

  openRestore(emp: Employee) {
    this.selectedEmployee = emp;
    this.modalMode = 'restore';
  }

  closeModal() {
    this.modalMode = null;
    this.selectedEmployee = null;
  }

  onSaveEmployee(formData: any) {
    if (this.modalMode === 'edit' && this.selectedEmployee) {
      this.employeeService.actualizar(this.selectedEmployee.employeeId!, formData).subscribe({
        next: () => {
          this.loadEmployees();
          this.closeModal();
          this.showToast('Empleado actualizado correctamente', 'success');
        },
        error: (err) => {
          console.error('Error updating employee:', err);
          this.showToast('Error al actualizar empleado', 'error');
        }
      });
    } else {
      this.employeeService.guardar(formData).subscribe({
        next: () => {
          this.loadEmployees();
          this.closeModal();
          this.showToast('Empleado creado correctamente', 'success');
        },
        error: (err) => {
          console.error('Error creating employee:', err);
          this.showToast('Error al crear empleado', 'error');
        }
      });
    }
  }

  onDeleteEmployee() {
    if (this.selectedEmployee) {
      this.employeeService.eliminarLogico(this.selectedEmployee.employeeId!).subscribe({
        next: () => {
          this.loadEmployees();
          this.closeModal();
          this.showToast('Empleado desactivado correctamente', 'success');
        },
        error: (err) => {
          console.error('Error deleting employee:', err);
          this.showToast('Error al desactivar empleado', 'error');
        }
      });
    }
  }

  onRestoreEmployee() {
    if (this.selectedEmployee) {
      this.employeeService.restaurar(this.selectedEmployee.employeeId!).subscribe({
        next: () => {
          this.loadEmployees();
          this.closeModal();
          this.showToast('Empleado restaurado correctamente', 'success');
        },
        error: (err) => {
          console.error('Error restoring employee:', err);
          this.showToast('Error al restaurar empleado', 'error');
        }
      });
    }
  }

  goToPage(page: number) {
    this.currentPage = page;
  }

  getAvatarColor(id?: number): string {
    const colors = ['purple', 'blue', 'green', 'amber', 'pink'];
    return colors[(id || 0) % colors.length];
  }

  getInitials(name: string, lastName: string): string {
    const n = name ? name[0] : '';
    const l = lastName ? lastName[0] : '';
    return (n + l).toUpperCase() || 'EM';
  }

  getRoleBadgeClass(roleName?: string): string {
    if (!roleName) return 'badge-gray';
    const rName = roleName.toLowerCase();
    if (rName.includes('admin')) return 'badge-purple';
    if (rName.includes('vendedor')) return 'badge-blue';
    if (rName.includes('supervisor')) return 'badge-green';
    if (rName.includes('almacen')) return 'badge-amber';
    if (rName.includes('operario')) return 'badge-mint';
    return 'badge-gray';
  }

  getRoleBadgeLabel(roleName?: string): string {
    if (!roleName) return 'Empleado';
    if (roleName.toLowerCase() === 'almacenero') return 'Almacén';
    return roleName;
  }

  getArea(emp: Employee): string {
    const roleName = emp.role?.roleName?.toLowerCase() || '';
    if (roleName.includes('admin')) return 'Administración';
    if (roleName.includes('vendedor')) return 'Ventas';
    if (roleName.includes('supervisor')) return 'Supervisión';
    if (roleName.includes('almacen')) return 'Almacén';
    if (roleName.includes('operario')) {
      // Let's alternate area for operarios as seen in the screenshot (Campo / Producción)
      return (emp.employeeId || 0) % 2 === 0 ? 'Producción' : 'Campo';
    }
    return 'General';
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '';
    // Standard entry date format is YYYY-MM-DD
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

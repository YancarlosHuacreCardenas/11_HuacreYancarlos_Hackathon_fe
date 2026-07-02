import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Employee } from '../../../../shared/interfaces/employee.interface';
import { Role } from '../../../../shared/interfaces/role.interface';
import { Ubigeo } from '../../../../shared/interfaces/ubigeo.interface';
import { RoleService } from '../../../../shared/services/role.service';
import { UbigeoService } from '../../../../shared/services/ubigeo.service';

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employee-form.html',
  styleUrls: ['./employee-form.css'],
})
export class EmployeeFormComponent implements OnInit, OnChanges {
  @Input() mode: 'create' | 'edit' | null = 'create';
  @Input() employee: Employee | null = null;

  @Output() save = new EventEmitter<Employee>();
  @Output() cancel = new EventEmitter<void>();

  form = {
    name: '',
    lastName: '',
    documentType: 'DNI',
    documentNumber: '',
    email: '',
    phone: '',
    address: '',
    entryDate: '',
    password: '',
    ubigeoCode: 0,
    roleId: 0,
    status: 'activo',
  };

  ubigeos: Ubigeo[] = [];
  roles: Role[] = [];
  errors: { [key: string]: string } = {};

  constructor(
    private ubigeoService: UbigeoService,
    private roleService: RoleService
  ) {}

  get isEdit(): boolean {
    return this.mode === 'edit';
  }

  get title(): string {
    return this.isEdit ? 'Editar Empleado' : 'Nuevo Empleado';
  }

  get subtitle(): string {
    return this.isEdit ? 'Actualice los datos del empleado' : 'Complete los datos del nuevo empleado';
  }

  get saveLabel(): string {
    return this.isEdit ? 'Actualizar Empleado' : 'Guardar Empleado';
  }

  ngOnInit(): void {
    this.loadUbigeos();
    this.loadRoles();
    this.fillForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['employee'] || changes['mode']) {
      this.fillForm();
    }
  }

  loadUbigeos() {
    this.ubigeoService.listar().subscribe({
      next: (data) => (this.ubigeos = data),
      error: (err) => console.error('Error loading ubigeos:', err),
    });
  }

  loadRoles() {
    this.roleService.listar('ACTIVO').subscribe({
      next: (data) => (this.roles = data),
      error: (err) => console.error('Error loading roles:', err),
    });
  }

  private fillForm(): void {
    if (this.isEdit && this.employee) {
      this.form = {
        name: this.employee.name || '',
        lastName: this.employee.lastName || '',
        documentType: this.employee.documentType || 'DNI',
        documentNumber: this.employee.documentNumber || '',
        email: this.employee.email || '',
        phone: this.employee.phone || '',
        address: this.employee.address || '',
        entryDate: this.employee.entryDate || '',
        password: '', // blank on edit, only send if entered
        ubigeoCode: this.employee.ubigeo?.ubigeoCode || 0,
        roleId: this.employee.role?.roleId || 0,
        status: this.employee.status || 'activo',
      };
    } else {
      this.form = {
        name: '',
        lastName: '',
        documentType: 'DNI',
        documentNumber: '',
        email: '',
        phone: '',
        address: '',
        entryDate: new Date().toISOString().split('T')[0], // Default to today
        password: '',
        ubigeoCode: 0,
        roleId: 0,
        status: 'activo',
      };
    }
    this.errors = {};
  }

  validate(): boolean {
    this.errors = {};
    if (!this.form.name.trim()) this.errors['name'] = 'El nombre es requerido';
    if (!this.form.lastName.trim()) this.errors['lastName'] = 'El apellido es requerido';
    if (!this.form.documentNumber.trim()) this.errors['documentNumber'] = 'El número de documento es requerido';
    if (!this.form.email.trim()) {
      this.errors['email'] = 'El correo electrónico es requerido';
    } else if (!/\S+@\S+\.\S+/.test(this.form.email)) {
      this.errors['email'] = 'El formato del correo es inválido';
    }
    if (!this.form.phone.trim()) {
      this.errors['phone'] = 'El teléfono es requerido';
    } else if (this.form.phone.trim().length !== 9) {
      this.errors['phone'] = 'El teléfono debe tener 9 dígitos';
    }
    if (!this.form.address.trim()) this.errors['address'] = 'La dirección es requerida';
    if (!this.form.entryDate) this.errors['entryDate'] = 'La fecha de ingreso es requerida';
    if (!this.isEdit && !this.form.password.trim()) this.errors['password'] = 'La contraseña es requerida';
    if (!this.form.ubigeoCode) this.errors['ubigeo'] = 'El ubigeo es requerido';
    if (!this.form.roleId) this.errors['role'] = 'El rol es requerido';
    
    return Object.keys(this.errors).length === 0;
  }

  onSave(): void {
    if (!this.validate()) return;

    const { ubigeoCode, roleId, password, ...rest } = this.form;
    
    const payload: any = {
      ...rest,
      ubigeo: { ubigeoCode },
      role: { roleId },
    };

    // Only include password if creating, or if editing and a new password was typed
    if (!this.isEdit || (this.isEdit && password.trim())) {
      payload.password = password;
    }

    this.save.emit(payload);
  }

  onCancel(): void {
    this.cancel.emit();
  }
}

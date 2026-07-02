import { Component, Input, Output, EventEmitter, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { OrderRequest, OrderResponse } from '../../models/order.model';
import { Customer } from '../../../../features/customers/models/customer.model';
import { Employee } from '../../../../shared/interfaces/employee.interface';
import { ProductSale } from '../../../../features/productsale/models/productsale.model';
import { CustomerService } from '../../../../features/customers/services/customer.service';
import { EmployeeService } from '../../../../shared/services/employee.service';
import { ProductSaleService } from '../../../../features/productsale/services/productsale.service';

// Re-export para que order-list pueda importarlo
export type OrderFormPayload = OrderRequest;

interface DetailLine {
  productsSaleId: number | null;
  quantity:       number;
  unitPrice:      number;
  subtotal:       number;
}

@Component({
  selector: 'app-order-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './order-form.html',
  styleUrls: ['./order-form.css'],
})
export class OrderFormComponent implements OnInit {
  @Input() mode: 'create' | 'edit' | 'view' = 'create';
  @Input() order: OrderResponse | null = null;

  @Output() save   = new EventEmitter<OrderRequest>();
  @Output() cancel = new EventEmitter<void>();

  customers:      Customer[]    = [];
  employees:      Employee[]    = [];
  products:       ProductSale[] = [];
  loadingCatalogs = true;

  statusOptions = [
    { value: 'pendiente',  label: 'Pendiente'  },
    { value: 'en proceso', label: 'En Proceso' },
    { value: 'enviado',    label: 'Enviado'    },
    { value: 'entregado',  label: 'Entregado'  },
    { value: 'cancelado',  label: 'Cancelado'  },
  ];

  form = {
    idCustomer:        null as number | null,
    employeeId:        null as number | null,
    estimatedDelivery: '',
    notes:             '',
    status:            'pendiente',
  };

  details: DetailLine[] = [];
  errors:  { [key: string]: string } = {};

  // Fecha mínima = hoy en formato YYYY-MM-DD para el atributo [min] del input date
  readonly today = new Date().toISOString().split('T')[0];

  get isReadOnly() { return this.mode === 'view'; }
  get title() {
    return this.mode === 'create' ? 'Nuevo Pedido'
         : this.mode === 'edit'   ? 'Editar Pedido'
         : 'Detalle del Pedido';
  }
  get subtitle() {
    return this.mode === 'create' ? 'Registra un nuevo pedido de cliente'
         : this.mode === 'edit'   ? 'Modifica los datos del pedido'
         : 'Información completa del pedido';
  }
  get totalCalculado(): number {
    return this.details.reduce((acc, d) => acc + (Number(d.subtotal) || 0), 0);
  }
  get canSubmit(): boolean {
    return !this.loadingCatalogs &&
           !!this.form.idCustomer &&
           !!this.form.employeeId &&
           !!this.form.estimatedDelivery &&
           this.details.some(d => d.productsSaleId && d.quantity > 0 && d.unitPrice > 0);
  }

  get selectedCustomerName(): string {
    const c = this.customers.find(x => x.idCustomer === this.form.idCustomer);
    if (c) return `${c.customerName} ${c.customerLastname}`;
    return this.order?.customerName ?? '—';
  }
  get selectedEmployeeName(): string {
    const e = this.employees.find(x => x.employeeId === this.form.employeeId);
    if (e) return `${e.name} ${e.lastName}`;
    return this.order?.employeeName ?? '—';
  }

  normalizeStatus(s?: string): string {
    const v = (s ?? '').toLowerCase().trim();
    if (v.startsWith('pend'))   return 'pendiente';
    if (v.includes('proceso'))  return 'en proceso';
    if (v.startsWith('envi'))   return 'enviado';
    if (v.startsWith('entreg')) return 'entregado';
    if (v.startsWith('cancel')) return 'cancelado';
    return 'pendiente';
  }
  statusLabel(s?: string): string {
    return this.statusOptions.find(o => o.value === this.normalizeStatus(s))?.label ?? 'Pendiente';
  }
  getProductName(id: number | null): string {
    if (!id) return '—';
    return this.products.find(p => p.productsSaleId === id)?.productName ?? '—';
  }
  formatCurrency(v: number) {
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(v);
  }

  constructor(
    private customerSvc:    CustomerService,
    private employeeSvc:    EmployeeService,
    private productSaleSvc: ProductSaleService,
    private cdr:            ChangeDetectorRef,
  ) {}

  ngOnInit() { this.loadCatalogs(); }

  loadCatalogs() {
    this.loadingCatalogs = true;
    const customers$ = this.customerSvc.listar().pipe(catchError(() => of([] as Customer[])));
    const employees$ = this.employeeSvc.listar().pipe(catchError(() => of([] as Employee[])));
    const products$  = this.productSaleSvc.listarActivos().pipe(
      catchError(() => this.productSaleSvc.listar().pipe(catchError(() => of([] as ProductSale[]))))
    );

    forkJoin({ customers: customers$, employees: employees$, products: products$ })
      .subscribe(({ customers, employees, products }) => {
        this.customers = customers.filter(c => c.status === true);
        this.employees = employees.filter(e => !e.status || e.status.toLowerCase() === 'activo');
        this.products  = products;
        this.loadingCatalogs = false;
        this.populateForm();
        this.cdr.detectChanges();
      });
  }

  private populateForm() {
    if (this.order) {
      this.form.estimatedDelivery = this.order.estimatedDelivery ?? '';
      this.form.notes             = this.order.notes ?? '';
      this.form.status            = this.normalizeStatus(this.order.status);

      this.details = (this.order.details ?? []).map(d => ({
        productsSaleId: d.productsSaleId,
        quantity:       d.quantity,
        unitPrice:      Number(d.unitPrice),
        subtotal:       Number(d.subtotal),
      }));

      setTimeout(() => {
        this.form.idCustomer = this.order!.idCustomer ?? null;
        this.form.employeeId = this.order!.employeeId ?? null;
        if (this.details.length === 0) this.addDetail();
        this.cdr.detectChanges();
      }, 50);
    } else {
      this.addDetail();
    }
  }

  addDetail()          { this.details.push({ productsSaleId: null, quantity: 1, unitPrice: 0, subtotal: 0 }); }
  removeDetail(i: number) { if (this.details.length > 1) this.details.splice(i, 1); }

  onProductChange(i: number) {
    const line = this.details[i];
    const prod = this.products.find(p => p.productsSaleId === Number(line.productsSaleId));
    if (prod) { line.unitPrice = Number(prod.price); line.subtotal = line.unitPrice * Number(line.quantity); }
  }
  onQtyOrPriceChange(i: number) {
    const line = this.details[i];
    line.subtotal = Number(line.unitPrice) * Number(line.quantity);
  }

  onSubmit() {
    this.errors = {};
    if (!this.form.idCustomer)        this.errors['idCustomer']        = 'El cliente es requerido';
    if (!this.form.employeeId)        this.errors['employeeId']        = 'El empleado es requerido';
    if (!this.form.estimatedDelivery) this.errors['estimatedDelivery'] = 'La fecha de entrega es requerida';

    // Validar que haya al menos 1 producto con producto, cantidad y precio válidos
    const validDetails = this.details.filter(d => d.productsSaleId && d.quantity > 0 && d.unitPrice > 0);
    if (validDetails.length === 0) {
      this.errors['details'] = 'Debes seleccionar al menos un producto con cantidad y precio mayor a 0';
    }

    if (Object.keys(this.errors).length > 0) return;

    // Armar payload exactamente como OrderRequest.java espera:
    // { estimatedDelivery, status, notes, employee:{employeeId},
    //   customer:{idCustomer}, details:[{quantity, unitPrice, subtotal, productSale:{productsSaleId}}] }
    const total = validDetails.reduce((acc, d) => acc + d.quantity * d.unitPrice, 0);

    const payload: OrderRequest = {
      estimatedDelivery: this.form.estimatedDelivery,
      status:            this.form.status,
      notes:             this.form.notes?.trim() || '',
      totalEstimated:    total,
      employee:          { employeeId: Number(this.form.employeeId) },
      customer:          { idCustomer: Number(this.form.idCustomer) },
      details:           validDetails.map(d => ({
        quantity:    Number(d.quantity),
        unitPrice:   Number(d.unitPrice),
        subtotal:    Number(d.quantity) * Number(d.unitPrice),
        productSale: { productsSaleId: Number(d.productsSaleId) },
      })),
    };

    this.save.emit(payload);
  }
}

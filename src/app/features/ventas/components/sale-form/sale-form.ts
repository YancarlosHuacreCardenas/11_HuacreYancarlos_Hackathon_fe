import { Component, Input, Output, EventEmitter, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { SaleRequest, SaleResponse } from '../../models/sale.model';
import { Customer } from '../../../../features/customers/models/customer.model';
import { Employee } from '../../../../shared/interfaces/employee.interface';
import { ProductSale } from '../../../../features/productsale/models/productsale.model';
import { CustomerService } from '../../../../features/customers/services/customer.service';
import { EmployeeService } from '../../../../shared/services/employee.service';
import { ProductSaleService } from '../../../../features/productsale/services/productsale.service';

interface DetailLine {
  productsSaleId: number | null;
  productAmount:  number;
  unitPrice:      number;
  subtotalCost:   number;
}

@Component({
  selector: 'app-sale-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sale-form.html',
  styleUrls: ['./sale-form.css'],
})
export class SaleFormComponent implements OnInit {
  @Input() mode: 'create' | 'edit' | 'view' = 'create';
  @Input() sale: SaleResponse | null = null;

  @Output() save   = new EventEmitter<SaleRequest>();
  @Output() cancel = new EventEmitter<void>();

  customers:      Customer[]    = [];
  employees:      Employee[]    = [];
  products:       ProductSale[] = [];
  loadingCatalogs = true;

  receiptTypes   = ['boleta', 'factura', 'ticket'];
  paymentMethods = ['efectivo', 'tarjeta', 'transferencia', 'yape', 'plin'];
  statusOptions  = [
    { value: 'completada', label: 'Completada' },
    { value: 'pendiente',  label: 'Pendiente'  },
    { value: 'anulada',    label: 'Anulada'    },
  ];

  form = {
    idCustomer:    null as number | null,
    employeeId:    null as number | null,
    receiptType:   'boleta',
    paymentMethod: 'efectivo',
    status:        'completada',
  };

  details: DetailLine[] = [];
  errors: { [key: string]: string } = {};
  submitted = false;

  get isReadOnly() { return this.mode === 'view'; }
  get title() {
    return this.mode === 'create' ? 'Nueva Venta'
         : this.mode === 'edit'   ? 'Editar Venta'
         : 'Detalle de Venta';
  }
  get subtitle() {
    return this.mode === 'create' ? 'Registra una nueva venta al cliente'
         : this.mode === 'edit'   ? 'Modifica los datos de la venta'
         : 'Información completa de la venta';
  }
  get totalCost(): number {
    return this.details.reduce((acc, d) => acc + (Number(d.subtotalCost) || 0), 0);
  }
  get canSubmit(): boolean {
    return !this.loadingCatalogs;
  }

  private validate(): boolean {
    this.errors = {};

    if (!this.submitted) return true;

    // Validar cliente
    if (!this.form.idCustomer) {
      this.errors['idCustomer'] = 'El cliente es requerido';
    }

    // Validar empleado/vendedor
    if (!this.form.employeeId) {
      this.errors['employeeId'] = 'El vendedor es requerido';
    }

    // Validar detalles
    if (!this.details || this.details.length === 0) {
      this.errors['details'] = 'Debe agregar al menos un producto';
    } else {
      const invalidLines = this.details.filter(d =>
        !d.productsSaleId ||
        !d.productAmount ||
        d.productAmount <= 0 ||
        d.unitPrice == null ||
        d.unitPrice < 0
      );

      if (invalidLines.length > 0) {
        this.errors['details'] = `Hay ${invalidLines.length} línea(s) de producto incompleta(s). Verifica que tengan producto y cantidad > 0`;
      }
    }

    return Object.keys(this.errors).length === 0;
  }

  constructor(
    private customerSvc:    CustomerService,
    private employeeSvc:    EmployeeService,
    private productSaleSvc: ProductSaleService,
    private cdr:            ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.loadCatalogs();
  }

  loadCatalogs() {
    this.loadingCatalogs = true;

    // Cada llamada tiene su propio catchError → nunca cancela el forkJoin
    const customers$ = this.customerSvc.listar().pipe(catchError(() => of([] as Customer[])));
    const employees$ = this.employeeSvc.listar().pipe(catchError(() => of([] as Employee[])));

    // Intenta /activos primero, si falla usa /api/product-sale general
    const products$ = this.productSaleSvc.listarActivos().pipe(
      catchError(() => this.productSaleSvc.listar().pipe(catchError(() => of([] as ProductSale[]))))
    );

    forkJoin({ customers: customers$, employees: employees$, products: products$ })
      .subscribe(({ customers, employees, products }) => {
        // Filtrar activos en frontend
        this.customers = customers.filter(c => c.status === true);
        this.employees = employees.filter(e =>
          !e.status || e.status.toLowerCase() === 'activo'
        );
        this.products = products;

        this.loadingCatalogs = false;

        // Poblar form DESPUÉS de que las opciones existen en el DOM
        this.populateForm();
        this.cdr.detectChanges();
      });
  }

  private populateForm() {
    if (this.sale) {
      this.form.receiptType   = this.sale.receiptType   ?? 'boleta';
      this.form.paymentMethod = this.sale.paymentMethod ?? 'efectivo';
      // normalizeStatus garantiza que el valor coincida con los botones ('completada','pendiente','anulada')
      this.form.status        = this.normalizeStatus(this.sale.status);

      setTimeout(() => {
        this.form.idCustomer = this.sale!.idCustomer ?? null;
        this.form.employeeId = this.sale!.employeeId ?? null;

        this.details = (this.sale!.details ?? []).map(d => ({
          productsSaleId: d.productsSaleId,
          productAmount:  d.productAmount,
          unitPrice:      Number(d.unitPrice),
          subtotalCost:   Number(d.subtotalCost),
        }));

        if (this.details.length === 0) this.addDetail();
        this.cdr.detectChanges();
      }, 50);

    } else {
      if (this.details.length === 0) this.addDetail();
    }
  }

  addDetail() {
    this.details.push({ productsSaleId: null, productAmount: 1, unitPrice: 0, subtotalCost: 0 });
  }

  removeDetail(i: number) {
    if (this.details.length > 1) this.details.splice(i, 1);
  }

  onProductChange(i: number) {
    const line = this.details[i];
    const prod = this.products.find(p => p.productsSaleId === Number(line.productsSaleId));
    if (prod) {
      line.unitPrice    = Number(prod.price);
      line.subtotalCost = line.unitPrice * Number(line.productAmount);
    }
  }

  onQtyOrPriceChange(i: number) {
    const line = this.details[i];
    line.subtotalCost = Number(line.unitPrice) * Number(line.productAmount);
  }

  getProductName(id: number | null): string {
    if (!id) return '—';
    return this.products.find(p => p.productsSaleId === id)?.productName ?? '—';
  }

  normalizeStatus(s?: string): string {
    const v = (s ?? '').toLowerCase().trim();
    if (v.startsWith('complet')) return 'completada';
    if (v.startsWith('pend'))    return 'pendiente';
    if (v.startsWith('anul') || v.startsWith('cancel')) return 'anulada';
    return 'completada';
  }

  statusLabel(s?: string): string {
    switch (this.normalizeStatus(s)) {
      case 'completada': return 'Completada';
      case 'pendiente':  return 'Pendiente';
      case 'anulada':    return 'Anulada';
      default:           return 'Completada';
    }
  }

  formatCurrency(v: number) {
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(v);
  }

  onSubmit() {
    this.submitted = true;
    if (!this.validate()) return;

    // Calcular total
    const totalCost = this.details.reduce(
      (acc, d) => acc + Number(d.unitPrice) * Number(d.productAmount), 0
    );

    // Armar payload exactamente como espera SaleRequest.java:
    // { receiptType, paymentMethod, totalCost, status,
    //   employee:{employeeId}, customer:{idCustomer},
    //   details:[{ unitPrice, productAmount, subtotalCost, productSale:{productsSaleId} }] }
    const payload: SaleRequest = {
      receiptType:   this.form.receiptType,
      paymentMethod: this.form.paymentMethod,
      status:        this.form.status,
      totalCost,
      employee: { employeeId: this.form.employeeId! },
      customer: { idCustomer: this.form.idCustomer! },
      details: this.details.map(d => ({
        unitPrice:     Number(d.unitPrice),
        productAmount: Number(d.productAmount),
        subtotalCost:  Number(d.unitPrice) * Number(d.productAmount),
        productSale:   { productsSaleId: Number(d.productsSaleId) },
      })),
    };
    this.save.emit(payload);
  }
}

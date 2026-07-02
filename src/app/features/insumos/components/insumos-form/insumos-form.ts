import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductSupply, CATEGORY_MAP, MIN_STOCK_MAP, CATEGORY_SUPPLIER_MAP } from '../../models/product-supply.model';

const DEFAULT_IMAGE_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

@Component({
  selector: 'app-insumos-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './insumos-form.html',
  styleUrls: ['./insumos-form.css']
})
export class InsumosFormComponent implements OnInit, OnChanges {

  @Input() mode: 'create' | 'edit' | 'view' | null = 'create';
  @Input() product: ProductSupply | null = null;

  @Output() save = new EventEmitter<ProductSupply>();
  @Output() cancel = new EventEmitter<void>();

  form = {
    productName: '',
    description: '',
    price: 0,
    availableStock: 0,
    expiryDate: '',
    unitMeasurement: 'kg',
    productImage: DEFAULT_IMAGE_BASE64,
    categoryId: 1
  };

  imagePreview: string | null = null;
  categories = Object.entries(CATEGORY_MAP).map(([id, name]) => ({ id: +id, name }));
  errors: { [key: string]: string } = {};

  get isEdit(): boolean { return this.mode === 'edit'; }
  get isView(): boolean { return this.mode === 'view'; }
  
  get title(): string { 
    if (this.isView) return 'Detalle de Insumo';
    return this.isEdit ? 'Editar Insumo' : 'Nuevo Insumo'; 
  }
  
  get subtitle(): string { 
    if (this.isView) return 'Información completa del insumo seleccionado';
    return this.isEdit ? 'Actualiza los datos del insumo' : 'Complete los datos para registrar el nuevo insumo'; 
  }
  
  get saveLabel(): string { 
    return this.isEdit ? 'Guardar Cambios' : 'Registrar Insumo'; 
  }

  // Visual helper: calculated code
  get calculatedCode(): string {
    const categoryPrefixes: { [key: number]: string } = {
      1: 'SEM',
      2: 'FER',
      3: 'HER',
      4: 'INS',
      5: 'SUS',
      6: 'ENV'
    };
    const prefix = categoryPrefixes[this.form.categoryId] || 'INS';
    const idStr = this.product?.productId ? String(this.product.productId).padStart(3, '0') : '001';
    return `${prefix}-${idStr}`;
  }

  // Visual helper: dynamic supplier based on category
  get dynamicSupplier(): string {
    return CATEGORY_SUPPLIER_MAP[this.form.categoryId] || '—';
  }

  // Visual helper: dynamic stock minimum based on category
  get dynamicMinStock(): number {
    return MIN_STOCK_MAP[this.form.categoryId] || 0;
  }

  ngOnInit(): void {
    this.fillForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['product'] || changes['mode']) {
      this.fillForm();
    }
  }

  private fillForm(): void {
    if (this.product) {
      // Expiry date format for <input type="date"> needs to be YYYY-MM-DD
      let formattedDate = '';
      if (this.product.expiryDate) {
        formattedDate = this.product.expiryDate.split('T')[0];
      } else {
        const nextYear = new Date();
        nextYear.setFullYear(nextYear.getFullYear() + 1);
        formattedDate = nextYear.toISOString().split('T')[0];
      }

      this.form = {
        productName: this.product.productName || '',
        description: this.product.description || '',
        price: this.product.price || 0,
        availableStock: this.product.availableStock || 0,
        expiryDate: formattedDate,
        unitMeasurement: this.product.unitMeasurement || 'kg',
        productImage: this.product.productImage || DEFAULT_IMAGE_BASE64,
        categoryId: this.product.category?.categoryId ?? 1
      };

      if (this.product.productImage && this.product.productImage !== DEFAULT_IMAGE_BASE64) {
        this.imagePreview = 'data:image/png;base64,' + this.product.productImage;
      } else {
        this.imagePreview = null;
      }
    } else {
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      const formattedDate = nextYear.toISOString().split('T')[0];

      this.form = {
        productName: '',
        description: '',
        price: 0,
        availableStock: 0,
        expiryDate: formattedDate,
        unitMeasurement: 'kg',
        productImage: DEFAULT_IMAGE_BASE64,
        categoryId: 1
      };
      this.imagePreview = null;
    }
    this.errors = {};
  }

  onFileSelected(event: any): void {
    if (this.isView) return;
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.errors['image'] = 'Por favor seleccione un archivo de imagen válido';
        return;
      }
      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        this.errors['image'] = 'La imagen es muy grande (máximo 2MB)';
        return;
      }

      delete this.errors['image'];

      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result as string;
        this.imagePreview = base64String;
        // Strip the data:image/*;base64, prefix for the backend
        this.form.productImage = base64String.split(',')[1];
      };
      reader.readAsDataURL(file);
    }
  }

  validate(): boolean {
    this.errors = {};
    if (!this.form.productName.trim()) {
      this.errors['productName'] = 'El nombre del insumo es requerido';
    }
    if (!this.form.description.trim()) {
      this.errors['description'] = 'La descripción es requerida';
    }
    if (this.form.price === null || this.form.price === undefined || this.form.price < 0) {
      this.errors['price'] = 'El precio debe ser mayor o igual a 0';
    }
    if (this.form.availableStock === null || this.form.availableStock === undefined || this.form.availableStock < 0) {
      this.errors['availableStock'] = 'El stock debe ser mayor o igual a 0';
    }
    if (!this.form.expiryDate) {
      this.errors['expiryDate'] = 'La fecha de vencimiento es requerida';
    }
    // Image is optional; no validation error for missing image
    // if (!this.form.productImage || this.form.productImage === DEFAULT_IMAGE_BASE64) {
    //   this.errors['image'] = 'La imagen del producto es obligatoria';
    // }
    return Object.keys(this.errors).length === 0;
  }

  onSave(): void {
    if (this.isView) return;
    if (!this.validate()) return;

    const { categoryId, expiryDate, ...rest } = this.form;
    
    // Convert expiryDate string (YYYY-MM-DD) to ISO LocalDateTime format (YYYY-MM-DDTHH:MM:SS)
    const isoExpiryDate = expiryDate.includes('T') ? expiryDate : `${expiryDate}T12:00:00`;

    const payload: any = {
      ...rest,
      productId: this.product?.productId,
      expiryDate: isoExpiryDate,
      categoryId: categoryId, // Added for backend ProductSupplyRequest compatibility
      category: {
        categoryId: categoryId
      }
    };

    this.save.emit(payload);
  }

  onCancel(): void {
    this.cancel.emit();
  }
}

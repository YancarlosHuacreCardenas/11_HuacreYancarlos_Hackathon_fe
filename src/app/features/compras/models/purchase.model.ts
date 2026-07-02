import { Supplier } from '../../suppliers/models/supplier.model';
import { Employee } from '../../../shared/interfaces/employee.interface';
import { ProductSupply } from '../../insumos/models/product-supply.model';

export interface PurchaseDetail {
  idPurchasesDetail?: number;
  unitPrice: number;
  amountProduct: number;
  totalCost?: number;
  product: ProductSupply;
}

export interface Purchase {
  idPurchase?: number;
  supplier: Supplier;
  employee: Employee;
  datePurchases: string; // ISO string 'YYYY-MM-DDTHH:MM:SS'
  totalAmount?: number;
  status: string; // PENDIENTE, EN PROCESO, COMPLETADO, CANCELADO
  details: PurchaseDetail[];

  // Frontend helper fields matching the mockups
  deliveryDate?: string;
  notes?: string;
}

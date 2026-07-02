import { Employee } from '../../../shared/interfaces/employee.interface';
import { OrderDetail } from '../../pedidos/models/order.model';
import { ProductSale } from '../../productsale/models/productsale.model';

export interface ProductionBatch {
  batchId?: number;
  orderDetail?: OrderDetail;
  productSale?: ProductSale;
  employee?: Employee;
  quantityInitial: number;
  startDate: string; // LocalDate (YYYY-MM-DD)
  estimatedReadyDate: string; // LocalDate (YYYY-MM-DD)
  status: string; // e.g. "PENDIENTE", "EN_PROCESO", "COMPLETADO"
  observations: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductionStage {
  stageId?: number;
  stageName: string;
  quantityIn: number;
  quantityLost: number;
  startDate: string; // LocalDate (YYYY-MM-DD)
  endDate: string; // LocalDate (YYYY-MM-DD)
  observations: string;
  employee?: Employee;
  productionBatch?: ProductionBatch;
}

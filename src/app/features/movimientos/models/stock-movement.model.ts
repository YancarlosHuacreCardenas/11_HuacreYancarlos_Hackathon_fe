export interface StockMovement {
  movement?: number;
  movementType: string;       // 'ENTRADA' | 'SALIDA'
  movementReason: string;
  quantity: number;
  stockBefore?: number;
  stockAfter?: number;
  comments: string;
  movementDate?: string;      // ISO LocalDateTime
  createdAt?: string;
  status?: string;            // 'ACTIVO' | 'INACTIVO'
  deletedAt?: string;
  restoredAt?: string;

  // IDs de relaciones (request y response)
  employeeId?: number;
  saleId?: number;
  batchId?: number;
  productsSaleId?: number;
  productId?: number;
  idPurchase?: number;

  // Nombres resueltos en el response
  employeeName?: string;
  productSaleName?: string;
  productSupplyName?: string;
}

export interface StockMovementRequest {
  movementType: string;
  movementReason: string;
  quantity: number;
  stockBefore?: number;
  stockAfter?: number;
  comments: string;
  movementDate?: string;
  status?: string;
  employeeId?: number;
  saleId?: number;
  batchId?: number;
  productsSaleId?: number;
  productId?: number;
  idPurchase?: number;
}


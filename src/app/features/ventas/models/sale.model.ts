// ══════════════════════════════════════════
// Exactamente lo que espera POST /api/sale
// ══════════════════════════════════════════
export interface SaleRequest {
  receiptType:   string;
  paymentMethod: string;
  totalCost:     number;          // obligatorio según SaleRequest.java
  status?:       string;
  employee:      { employeeId: number };
  customer:      { idCustomer: number };
  details: {
    unitPrice:     number;
    productAmount: number;
    subtotalCost:  number;
    productSale:   { productsSaleId: number };
  }[];
}

// ══════════════════════════════════════════
// Lo que devuelve GET /api/sale  (entidad Sale con SaleDetail[] embebido)
// La Sale tiene: saleId, saleDate, receiptType, paymentMethod, status,
// totalCost, employee{...}, customer{...}, details[{idSaleDetail, unitPrice,
// productAmount, subtotalCost, productSale{...}}]
// ══════════════════════════════════════════
export interface SaleEntity {
  saleId?:       number;
  saleDate?:     string;
  receiptType:   string;
  paymentMethod: string;
  status?:       string;
  totalCost:     number;
  employee?: {
    employeeId: number;
    name:       string;
    lastName:   string;
    [key: string]: any;
  };
  customer?: {
    idCustomer:       number;
    customerName:     string;
    customerLastname: string;
    [key: string]: any;
  };
  details?: SaleDetailEntity[];
}

export interface SaleDetailEntity {
  idSaleDetail?:  number;
  unitPrice:      number;
  productAmount:  number;
  subtotalCost:   number;
  productSale?: {
    productsSaleId: number;
    productName?:   string;
    price?:         number;
    [key: string]:  any;
  };
}

// ══════════════════════════════════════════
// Modelo normalizado para el frontend
// ══════════════════════════════════════════
export interface SaleResponse {
  saleId:        number;
  saleDate:      string;
  receiptType:   string;
  paymentMethod: string;
  status:        string;
  totalCost:     number;
  employeeId:    number;
  employeeName:  string;
  idCustomer:    number;
  customerName:  string;
  details:       SaleDetailResponse[];
}

export interface SaleDetailResponse {
  idSaleDetail:   number;
  productsSaleId: number;
  productName:    string;
  productAmount:  number;
  unitPrice:      number;
  subtotalCost:   number;
}

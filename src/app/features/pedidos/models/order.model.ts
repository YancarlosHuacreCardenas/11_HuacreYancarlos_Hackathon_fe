// ══════════════════════════════════════════
// Exactamente lo que espera POST/PUT /api/order  (OrderRequest.java actualizado)
// ══════════════════════════════════════════
export interface OrderRequest {
  estimatedDelivery: string;                   // "YYYY-MM-DD"
  status:            string;
  notes?:            string;
  totalEstimated?:   number;
  employee:          { employeeId: number };
  customer:          { idCustomer: number };
  details: {
    quantity:     number;
    unitPrice:    number;
    subtotal:     number;
    productSale:  { productsSaleId: number };
  }[];
}

// ══════════════════════════════════════════
// Exactamente lo que devuelve GET /api/order  (OrderResponse.java)
// ══════════════════════════════════════════
export interface OrderResponse {
  orderId:           number;
  orderDate:         string;
  estimatedDelivery: string;
  status:            string;
  notes:             string;
  totalEstimated:    number;
  createdAt?:        string;
  updatedAt?:        string;
  employeeId:        number;
  employeeName:      string;
  idCustomer:        number;
  customerName:      string;
  details:           OrderDetailResponse[];
}

export interface OrderDetailResponse {
  idOrderDetail:  number;
  productsSaleId: number;
  productName:    string;
  quantity:       number;
  unitPrice:      number;
  subtotal:       number;
}

// Alias legacy para compatibilidad con produccion module
export interface OrderDetail {
  idOrderDetail?: number;
  quantity:       number;
  unitPrice:      number;
  subtotal:       number;
  order?:         { orderId: number; [key: string]: any };
  productSale?:   { productsSaleId: number; [key: string]: any };
}

// Alias legacy usado en order.service
export type OrderDetailEntity = OrderDetail;

// Alias legacy
export interface OrderDetailLine {
  idOrderDetail?:  number;
  productsSaleId:  number | null;
  productName:     string;
  quantity:        number;
  unitPrice:       number;
  subtotal:        number;
}

// OrderWithDetails = OrderResponse (mismo shape, alias para compatibilidad)
export type OrderWithDetails = OrderResponse;

// Order legacy (para no romper otras referencias)
export interface Order {
  orderId?:          number;
  orderDate?:        string;
  estimatedDelivery: string;
  status?:           string;
  notes:             string;
  totalEstimated:    number;
  employee?: { employeeId: number; [key: string]: any };
  customer?: { idCustomer: number; [key: string]: any };
}


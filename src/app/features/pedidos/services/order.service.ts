import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { OrderRequest, OrderResponse } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class OrderService {

  private apiUrl = '/api/order';

  constructor(private http: HttpClient) {}

  listar(): Observable<OrderResponse[]> {
    return this.http.get<OrderResponse[]>(this.apiUrl);
  }

  listarPorId(id: number): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`${this.apiUrl}/${id}`);
  }

  /**
   * POST /api/order
   * Body: { estimatedDelivery, status, notes, totalEstimated,
   *         employee:{employeeId}, customer:{idCustomer},
   *         details:[{quantity, unitPrice, subtotal, productSale:{productsSaleId}}] }
   */
  guardar(req: OrderRequest): Observable<OrderResponse> {
    return this.http.post<OrderResponse>(this.apiUrl, req);
  }

  /**
   * PUT /api/order/{id} — misma estructura que POST
   */
  actualizar(id: number, req: OrderRequest): Observable<OrderResponse> {
    return this.http.put<OrderResponse>(`${this.apiUrl}/${id}`, req);
  }

  eliminar(id: number): Observable<OrderResponse> {
    return this.http.delete<OrderResponse>(`${this.apiUrl}/${id}`);
  }

  restaurar(id: number): Observable<OrderResponse> {
    return this.http.patch<OrderResponse>(`${this.apiUrl}/restaurar/${id}`, {});
  }
}

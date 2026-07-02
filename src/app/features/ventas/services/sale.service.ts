import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { SaleRequest, SaleResponse, SaleEntity } from '../models/sale.model';

@Injectable({ providedIn: 'root' })
export class SaleService {

  private apiUrl = '/api/sale';

  constructor(private http: HttpClient) {}

  // ── Mapea entidad del backend → modelo normalizado del frontend ──
  private mapEntity(s: SaleEntity): SaleResponse {
    const details = (s.details ?? []).map(d => ({
      idSaleDetail:   d.idSaleDetail ?? 0,
      productsSaleId: d.productSale?.['productsSaleId'] ?? 0,
      productName:    d.productSale?.['productName']    ?? '—',
      productAmount:  d.productAmount,
      unitPrice:      Number(d.unitPrice),
      subtotalCost:   Number(d.subtotalCost),
    }));

    return {
      saleId:        s.saleId!,
      saleDate:      s.saleDate ?? '',
      receiptType:   s.receiptType,
      paymentMethod: s.paymentMethod,
      status:        s.status ?? 'completada',
      totalCost:     Number(s.totalCost),
      employeeId:    s.employee?.employeeId ?? 0,
      employeeName:  s.employee
        ? `${s.employee.name ?? ''} ${s.employee.lastName ?? ''}`.trim()
        : '—',
      idCustomer:   s.customer?.idCustomer ?? 0,
      customerName: s.customer
        ? `${s.customer.customerName ?? ''} ${s.customer.customerLastname ?? ''}`.trim()
        : '—',
      details,
    };
  }

  listar(): Observable<SaleResponse[]> {
    return this.http.get<SaleEntity[]>(this.apiUrl).pipe(
      map(list => list.map(s => this.mapEntity(s)))
    );
  }

  listarPorId(id: number): Observable<SaleResponse> {
    return this.http.get<SaleEntity>(`${this.apiUrl}/${id}`).pipe(
      map(s => this.mapEntity(s))
    );
  }

  /**
   * POST /api/sale — envía SaleRequest exactamente como espera el backend:
   * { receiptType, paymentMethod, totalCost, employee:{employeeId},
   *   customer:{idCustomer}, details:[{unitPrice, productAmount, subtotalCost,
   *   productSale:{productsSaleId}}] }
   */
  guardar(req: SaleRequest): Observable<SaleResponse> {
    return this.http.post<SaleEntity>(this.apiUrl, req).pipe(
      map(s => this.mapEntity(s))
    );
  }

  /**
   * PUT /api/sale/{id} — misma estructura que POST
   */
  actualizar(id: number, req: SaleRequest): Observable<SaleResponse> {
    return this.http.put<SaleEntity>(`${this.apiUrl}/${id}`, req).pipe(
      map(s => this.mapEntity(s))
    );
  }

  eliminar(id: number): Observable<SaleResponse> {
    return this.http.delete<SaleEntity>(`${this.apiUrl}/${id}`).pipe(
      map(s => this.mapEntity(s))
    );
  }
}

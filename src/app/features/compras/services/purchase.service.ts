import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Purchase } from '../models/purchase.model';

@Injectable({
  providedIn: 'root'
})
export class PurchaseService {
  private apiUrl = '/api/purchase';

  constructor(private http: HttpClient) { }

  private mapFromBackend(res: any): Purchase {
    return {
      idPurchase: res.idPurchase,
      supplier: {
        supplierId: res.supplierId,
        companyName: res.supplierCompanyName
      } as any,
      employee: {
        employeeId: res.employeeId,
        name: res.employeeName
      } as any,
      datePurchases: res.datePurchases,
      totalAmount: res.totalAmount,
      status: res.status,
      details: (res.details || []).map((d: any) => ({
        idPurchasesDetail: d.idPurchasesDetail,
        amountProduct: d.amountProduct,
        unitPrice: d.unitPrice,
        totalCost: d.totalCost,
        product: {
          productId: d.productId,
          productName: d.productName
        } as any
      }))
    };
  }

  listar(): Observable<Purchase[]> {
    return this.http.get<any[]>(this.apiUrl).pipe(
      map(data => data.map(item => this.mapFromBackend(item)))
    );
  }

  listarPorId(id: number): Observable<Purchase> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      map(item => this.mapFromBackend(item))
    );
  }

  listarPorEstado(status: string): Observable<Purchase[]> {
    return this.http.get<any[]>(`${this.apiUrl}/estado/${status}`).pipe(
      map(data => data.map(item => this.mapFromBackend(item)))
    );
  }

  guardar(purchase: Purchase): Observable<Purchase> {
    const payload = {
      supplierId: purchase.supplier?.supplierId,
      employeeId: purchase.employee?.employeeId,
      status: purchase.status,
      details: purchase.details?.map(d => ({
        productId: d.product?.productId,
        amountProduct: d.amountProduct,
        unitPrice: d.unitPrice
      }))
    };
    return this.http.post<Purchase>(this.apiUrl, payload);
  }

  actualizar(id: number, purchase: Purchase): Observable<Purchase> {
    const payload = {
      supplierId: purchase.supplier?.supplierId,
      employeeId: purchase.employee?.employeeId,
      status: purchase.status,
      details: purchase.details?.map(d => ({
        productId: d.product?.productId,
        amountProduct: d.amountProduct,
        unitPrice: d.unitPrice
      }))
    };
    return this.http.put<Purchase>(`${this.apiUrl}/${id}`, payload);
  }

  eliminarLogico(id: number): Observable<Purchase> {
    return this.http.patch<Purchase>(`${this.apiUrl}/eliminar/${id}`, {});
  }
}

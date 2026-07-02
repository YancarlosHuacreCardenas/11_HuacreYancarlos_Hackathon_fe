import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ProductSale } from '../models/productsale.model';

@Injectable({
  providedIn: 'root'
})
export class ProductSaleService {
  private apiUrl = '/api/product-sale';

  constructor(private http: HttpClient) { }

  private mapIncoming(p: any): ProductSale {
    return {
      ...p,
      categoryId: p.category?.categoryId ?? p.categoryId ?? 0
    };
  }

  private mapOutgoing(p: ProductSale): any {
    const { categoryId, category, ...rest } = p;
    return {
      ...rest,
      category: {
        categoryId: categoryId
      }
    };
  }

  listar(): Observable<ProductSale[]> {
    return this.http.get<ProductSale[]>(this.apiUrl).pipe(
      map(products => products.map(p => this.mapIncoming(p)))
    );
  }

  listarActivos(): Observable<ProductSale[]> {
    return this.http.get<ProductSale[]>(`${this.apiUrl}/activos`).pipe(
      map(products => products.map(p => this.mapIncoming(p)))
    );
  }

  listarInactivos(): Observable<ProductSale[]> {
    return this.http.get<ProductSale[]>(`${this.apiUrl}/inactivos`).pipe(
      map(products => products.map(p => this.mapIncoming(p)))
    );
  }

  listarPorId(id: number): Observable<ProductSale> {
    return this.http.get<ProductSale>(`${this.apiUrl}/${id}`).pipe(
      map(p => this.mapIncoming(p))
    );
  }

  guardar(productSale: ProductSale): Observable<ProductSale> {
    const body = this.mapOutgoing(productSale);
    return this.http.post<ProductSale>(this.apiUrl, body).pipe(
      map(p => this.mapIncoming(p))
    );
  }

  actualizar(id: number, productSale: ProductSale): Observable<ProductSale> {
    const body = this.mapOutgoing(productSale);
    return this.http.put<ProductSale>(`${this.apiUrl}/${id}`, body).pipe(
      map(p => this.mapIncoming(p))
    );
  }

  eliminar(id: number): Observable<ProductSale> {
    return this.http.patch<ProductSale>(`${this.apiUrl}/eliminar/${id}`, {}).pipe(
      map(p => this.mapIncoming(p))
    );
  }

  restaurar(id: number): Observable<ProductSale> {
    return this.http.patch<ProductSale>(`${this.apiUrl}/restaurar/${id}`, {}).pipe(
      map(p => this.mapIncoming(p))
    );
  }

  exportPdf(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/pdf`, { responseType: 'blob' });
  }

  exportExcel(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/excel`, { responseType: 'blob' });
  }
}
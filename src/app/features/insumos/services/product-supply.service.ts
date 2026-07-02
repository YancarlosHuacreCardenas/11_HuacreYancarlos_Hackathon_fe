import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProductSupply } from '../models/product-supply.model';

@Injectable({
  providedIn: 'root'
})
export class ProductSupplyService {

  private apiUrl = '/api/product-supply';

  constructor(private http: HttpClient) { }

  listar(): Observable<ProductSupply[]> {
    return this.http.get<ProductSupply[]>(this.apiUrl);
  }

  listarActivos(): Observable<ProductSupply[]> {
    return this.http.get<ProductSupply[]>(`${this.apiUrl}/activos`);
  }

  listarInactivos(): Observable<ProductSupply[]> {
    return this.http.get<ProductSupply[]>(`${this.apiUrl}/inactivos`);
  }

  listarPorId(id: number): Observable<ProductSupply> {
    return this.http.get<ProductSupply>(`${this.apiUrl}/${id}`);
  }

  guardar(product: ProductSupply): Observable<ProductSupply> {
    return this.http.post<ProductSupply>(this.apiUrl, product);
  }

  actualizar(id: number, product: ProductSupply): Observable<ProductSupply> {
    return this.http.put<ProductSupply>(`${this.apiUrl}/${id}`, product);
  }

  eliminarLogico(id: number): Observable<ProductSupply> {
    return this.http.patch<ProductSupply>(`${this.apiUrl}/eliminar/${id}`, {});
  }

  restaurar(id: number): Observable<ProductSupply> {
    return this.http.patch<ProductSupply>(`${this.apiUrl}/restaurar/${id}`, {});
  }
}

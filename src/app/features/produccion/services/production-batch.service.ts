import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProductionBatch } from '../models/production.model';

@Injectable({
  providedIn: 'root'
})
export class ProductionBatchService {
  private apiUrl = '/api/production-batch';

  constructor(private http: HttpClient) {}

  listar(): Observable<ProductionBatch[]> {
    return this.http.get<ProductionBatch[]>(this.apiUrl);
  }

  listarPorId(id: number): Observable<ProductionBatch> {
    return this.http.get<ProductionBatch>(`${this.apiUrl}/${id}`);
  }

  guardar(batch: ProductionBatch): Observable<ProductionBatch> {
    return this.http.post<ProductionBatch>(this.apiUrl, batch);
  }

  actualizar(id: number, batch: ProductionBatch): Observable<ProductionBatch> {
    return this.http.put<ProductionBatch>(`${this.apiUrl}/${id}`, batch);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}

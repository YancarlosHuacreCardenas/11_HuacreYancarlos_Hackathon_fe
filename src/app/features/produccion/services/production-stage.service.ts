import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProductionStage } from '../models/production.model';

@Injectable({
  providedIn: 'root'
})
export class ProductionStageService {
  private apiUrl = '/api/production-stage';

  constructor(private http: HttpClient) {}

  listar(): Observable<ProductionStage[]> {
    return this.http.get<ProductionStage[]>(this.apiUrl);
  }

  listarPorId(id: number): Observable<ProductionStage> {
    return this.http.get<ProductionStage>(`${this.apiUrl}/${id}`);
  }

  guardar(stage: ProductionStage): Observable<ProductionStage> {
    return this.http.post<ProductionStage>(this.apiUrl, stage);
  }

  actualizar(id: number, stage: ProductionStage): Observable<ProductionStage> {
    return this.http.put<ProductionStage>(`${this.apiUrl}/${id}`, stage);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}

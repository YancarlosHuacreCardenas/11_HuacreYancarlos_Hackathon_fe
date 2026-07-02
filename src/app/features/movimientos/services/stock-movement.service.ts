import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { StockMovement, StockMovementRequest } from '../models/stock-movement.model';

@Injectable({
  providedIn: 'root'
})
export class StockMovementService {
  private apiUrl = '/api/stock-movement';

  constructor(private http: HttpClient) {}

  /** Normaliza el movimiento recibido del backend.
   *  - Convierte arrays [yyyy,MM,dd,HH,mm,ss] a string ISO cuando el backend serializa LocalDateTime como array. */
  private mapIncoming(m: any): StockMovement {
    const toIso = (val: any): string | undefined => {
      if (!val) return undefined;
      if (Array.isArray(val)) {
        const [y, mo, d, h = 0, mi = 0, s = 0] = val;
        return new Date(y, mo - 1, d, h, mi, s).toISOString();
      }
      return String(val);
    };
    return {
      ...m,
      movementDate: toIso(m.movementDate),
      createdAt:    toIso(m.createdAt),
      deletedAt:    toIso(m.deletedAt),
      restoredAt:   toIso(m.restoredAt),
    };
  }

  listar(
    productsSaleId?: number,
    startDate?: string,
    endDate?: string,
    status?: string
  ): Observable<StockMovement[]> {
    let params = new HttpParams();
    if (productsSaleId != null) params = params.set('productsSaleId', String(productsSaleId));
    if (startDate)              params = params.set('startDate', startDate);
    if (endDate)                params = params.set('endDate', endDate);
    if (status)                 params = params.set('status', status);

    return this.http.get<StockMovement[]>(this.apiUrl, { params }).pipe(
      map(list => list.map(m => this.mapIncoming(m)))
    );
  }

  listarPorId(id: number): Observable<StockMovement> {
    return this.http.get<StockMovement>(`${this.apiUrl}/${id}`).pipe(
      map(m => this.mapIncoming(m))
    );
  }

  guardar(request: StockMovementRequest): Observable<StockMovement> {
    return this.http.post<StockMovement>(this.apiUrl, request).pipe(
      map(m => this.mapIncoming(m))
    );
  }

  actualizar(id: number, request: StockMovementRequest): Observable<StockMovement> {
    return this.http.put<StockMovement>(`${this.apiUrl}/${id}`, request).pipe(
      map(m => this.mapIncoming(m))
    );
  }

  eliminar(id: number): Observable<StockMovement> {
    return this.http.delete<StockMovement>(`${this.apiUrl}/${id}`).pipe(
      map(m => this.mapIncoming(m))
    );
  }

  restaurar(id: number): Observable<StockMovement> {
    return this.http.patch<StockMovement>(`${this.apiUrl}/restaurar/${id}`, {}).pipe(
      map(m => this.mapIncoming(m))
    );
  }
}


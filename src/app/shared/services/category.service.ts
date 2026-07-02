import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Category {
  categoryId: number;
  categoryName: string;
  categoryType: string;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private apiUrl = '/api/category';

  constructor(private http: HttpClient) { }

  listar(): Observable<Category[]> {
    return this.http.get<Category[]>(this.apiUrl);
  }
}

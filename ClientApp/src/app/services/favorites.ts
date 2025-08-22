import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuthService } from './auth';

@Injectable({
  providedIn: 'root'
})
export class FavoritesService {
  private apiUrl = 'http://localhost:5076/api/Favorites';
  private favoritesSubject = new BehaviorSubject<number[]>([]);
  public favorites$ = this.favoritesSubject.asObservable();

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {
    this.loadFavorites();
  }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  loadFavorites(): void {
    if (!this.authService.isLoggedIn()) {
      this.favoritesSubject.next([]);
      return;
    }

    this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() })
      .subscribe({
        next: (favorites) => {
          const productIds = favorites.map(f => f.productId);
          this.favoritesSubject.next(productIds);
        },
        error: (error) => {
          console.error('Error loading favorites:', error);
          this.favoritesSubject.next([]);
        }
      });
  }

  getFavorites(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() });
  }

  isFavorite(productId: number): boolean {
    return this.favoritesSubject.value.includes(productId);
  }

  toggleFavorite(productId: number): Observable<any> {
    if (this.isFavorite(productId)) {
      return this.removeFavorite(productId);
    } else {
      return this.addFavorite(productId);
    }
  }

  addFavorite(productId: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${productId}`, {}, { headers: this.getHeaders() })
      .pipe(
        tap(() => {
          const current = this.favoritesSubject.value;
          this.favoritesSubject.next([...current, productId]);
        })
      );
  }

  removeFavorite(productId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${productId}`, { headers: this.getHeaders() })
      .pipe(
        tap(() => {
          const current = this.favoritesSubject.value;
          this.favoritesSubject.next(current.filter(id => id !== productId));
        })
      );
  }

  clearFavorites(): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/clear`, { headers: this.getHeaders() })
      .pipe(
        tap(() => this.favoritesSubject.next([]))
      );
  }

  getFavoritesCount(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/count`, { headers: this.getHeaders() });
  }
}
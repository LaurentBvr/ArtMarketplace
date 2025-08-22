import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './my-orders.html',
  styleUrl: './my-orders.css'
})
export class MyOrdersComponent implements OnInit {
  orders: any[] = [];
  loading = true;
  errorMessage = '';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadOrders();
  }

  loadOrders() {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.get<any[]>('http://localhost:5076/api/Orders', { headers })
      .subscribe({
        next: (data) => {
          this.orders = data;
          this.loading = false;
          console.log('Orders loaded:', data);
        },
        error: (error) => {
          console.error('Error loading orders:', error);
          this.errorMessage = 'Erreur lors du chargement des commandes';
          this.loading = false;
        }
      });
  }

  getStatusClass(status: string): string {
    switch(status) {
      case 'Pending': return 'badge bg-warning';
      case 'Processing': return 'badge bg-info';
      case 'Shipped': return 'badge bg-primary';
      case 'Delivered': return 'badge bg-success';
      case 'Cancelled': return 'badge bg-danger';
      default: return 'badge bg-secondary';
    }
  }

  getStatusText(status: string): string {
    switch(status) {
      case 'Pending': return 'En attente';
      case 'Processing': return 'En préparation';
      case 'Shipped': return 'Expédiée';
      case 'Delivered': return 'Livrée';
      case 'Cancelled': return 'Annulée';
      default: return status;
    }
  }
}
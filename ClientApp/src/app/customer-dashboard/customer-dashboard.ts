import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';
import { FavoritesService } from '../services/favorites';  
import { CartService } from '../services/cart';  

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './customer-dashboard.html',
  styleUrl: './customer-dashboard.css'
})
export class CustomerDashboardComponent implements OnInit {
  customerData: any = null;
  recentOrders: any[] = [];
  favoriteProducts: any[] = []; 
  stats = {
    totalOrders: 0,
    totalSpent: 0,
    deliveredOrders: 0,
    pendingOrders: 0,
    favoritesCount: 0  
  };
  loading = true;
  activeTab = 'overview';  

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private favoritesService: FavoritesService,  
    private cartService: CartService 
  ) {}

  ngOnInit() {
    this.loadDashboardData();
    this.loadFavorites();  
  }

  loadDashboardData() {
    const token = this.authService.getToken();
    if (!token) return;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    // Charger les commandes du client
    this.http.get<any[]>('http://localhost:5076/api/Orders', { headers })
      .subscribe({
        next: (orders) => {
          this.recentOrders = orders.sort((a, b) => 
            new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
          );
          this.calculateStats();
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading orders:', error);
          this.loading = false;
        }
      });

    // Récupérer info client depuis le token
    const payload = JSON.parse(atob(token.split('.')[1]));
    this.customerData = {
      name: payload.unique_name,
      email: payload.email,
      id: payload.nameid
    };
  }

  // NOUVELLE MÉTHODE
  loadFavorites() {
    this.favoritesService.getFavorites().subscribe({
      next: (favorites) => {
        this.favoriteProducts = favorites;
        this.stats.favoritesCount = favorites.length;
        console.log('Favoris chargés:', favorites);
      },
      error: (error) => {
        console.error('Error loading favorites:', error);
        this.favoriteProducts = [];
      }
    });
  }

  calculateStats() {
    this.stats.totalOrders = this.recentOrders.length;
    this.stats.totalSpent = this.recentOrders.reduce((sum, order) => 
      sum + (order.totalAmount || 0), 0);
    this.stats.deliveredOrders = this.recentOrders.filter(order => 
      order.status === 'Delivered').length;
    this.stats.pendingOrders = this.recentOrders.filter(order => 
      order.status === 'Pending' || order.status === 'Processing').length;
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

  canReview(order: any): boolean {
    return order.status === 'Delivered';
  }

  removeFavorite(productId: number) {
    this.favoritesService.removeFavorite(productId).subscribe({
      next: () => {
        this.loadFavorites();
        console.log('Produit retiré des favoris');
      },
      error: (error) => console.error('Error removing favorite:', error)
    });
  }

  addToCart(product: any) {
  this.cartService.addToCart({
    productId: product.productId,   
    name: product.productName,
    price: product.productPrice,
    quantity: 1,                   
    imageUrl: product.productImage,
    stockQuantity: product.stockQuantity 
  });
  alert('Produit ajouté au panier !');
}

  clearAllFavorites() {
    if (confirm('Voulez-vous vraiment supprimer tous vos favoris ?')) {
      this.favoritesService.clearFavorites().subscribe({
        next: () => {
          this.loadFavorites();
          alert('Tous les favoris ont été supprimés');
        },
        error: (error) => console.error('Error clearing favorites:', error)
      });
    }
  }
}
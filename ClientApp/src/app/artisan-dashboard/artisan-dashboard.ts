import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-artisan-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './artisan-dashboard.html',
  styleUrl: './artisan-dashboard.css'
})
export class ArtisanDashboardComponent implements OnInit {
  artisanData: any = null;
  myProducts: any[] = [];
  myOrders: any[] = [];
  allOrderDetails: any[] = [];
  stats = {
    totalProducts: 0,
    totalSales: 0,
    totalRevenue: 0,
    averageRating: 0,
    pendingOrders: 0
  };
  loading = true;
  updatingOrderId: number | null = null;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    const token = this.authService.getToken();
    if (!token) return;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    const payload = JSON.parse(atob(token.split('.')[1]));
    const artisanId = parseInt(payload.nameid);

    // 1. D'abord charger les produits de l'artisan
    this.http.get<any[]>(`http://localhost:5076/api/Products/artisan/${artisanId}`, { headers })
    .subscribe({
      next: (products) => {
        this.myProducts = products;
        console.log('Produits chargés:', this.myProducts); 
        this.calculateProductStats();
          
          // 2. Ensuite charger les commandes
          this.loadOrders(headers, artisanId);
        },
        error: (error) => {
          console.error('Error loading products:', error);
          this.loading = false;
        }
      });
  }

  loadOrders(headers: HttpHeaders, artisanId: number) {
    // Charger toutes les commandes
    this.http.get<any[]>('http://localhost:5076/api/Orders', { headers })
      .subscribe({
        next: (allOrders) => {
          console.log('Toutes les commandes (liste):', allOrders);
          
          // Pour chaque commande, charger les détails
          const detailPromises = allOrders.map(order => 
            this.loadOrderDetail(order.id, headers)
          );
          
          Promise.all(detailPromises).then(detailedOrders => {
            // Filtrer seulement les commandes valides
            this.allOrderDetails = detailedOrders.filter(o => o !== null);
            console.log('Commandes avec détails:', this.allOrderDetails);
            
            // Filtrer celles de l'artisan
            this.filterArtisanOrders(artisanId);
            this.loading = false;
          });
        },
        error: (error) => {
          console.error('Error loading orders:', error);
          this.loading = false;
        }
      });
  }

  loadOrderDetail(orderId: number, headers: HttpHeaders): Promise<any> {
    return new Promise((resolve) => {
      this.http.get<any>(`http://localhost:5076/api/Orders/${orderId}`, { headers })
        .subscribe({
          next: (orderDetail) => {
            console.log(`Détails commande ${orderId}:`, orderDetail);
            resolve(orderDetail);
          },
          error: (error) => {
            console.error(`Erreur chargement commande ${orderId}:`, error);
            resolve(null);
          }
        });
    });
  }

  filterArtisanOrders(artisanId: number) {
    // Créer un Set des IDs de mes produits
    const myProductIds = new Set(this.myProducts.map(p => p.id));
    console.log('IDs de mes produits:', Array.from(myProductIds));
    
    // Filtrer les commandes qui contiennent mes produits
    this.myOrders = this.allOrderDetails.filter(order => {
      if (!order.items || !Array.isArray(order.items)) {
        console.log(`Commande ${order.id} n'a pas d'items`);
        return false;
      }
      
      // Vérifier si au moins un item est un de mes produits
      const hasMyProduct = order.items.some((item: any) => {
        const isMyProduct = myProductIds.has(item.productId);
        if (isMyProduct) {
          console.log(`Commande ${order.id} contient mon produit ${item.productId}`);
        }
        return isMyProduct;
      });
      
      return hasMyProduct;
    });

    console.log('Mes commandes filtrées:', this.myOrders);
    this.calculateOrderStats();
  }

  calculateProductStats() {
    this.stats.totalProducts = this.myProducts.length;
    
    // Calculer la note moyenne SEULEMENT pour les produits notés
    const productsWithRating = this.myProducts.filter(p => 
      p.averageRating && p.averageRating > 0
    );
    
    if (productsWithRating.length > 0) {
      const totalRating = productsWithRating.reduce((sum, product) => 
        sum + product.averageRating, 0
      );
      this.stats.averageRating = totalRating / productsWithRating.length;
    } else {
      this.stats.averageRating = 0; // Pas encore de notes
    }
    
    console.log('Stats produits:', {
      total: this.stats.totalProducts,
      avgRating: this.stats.averageRating
    });
  }

  calculateOrderStats() {
    this.stats.totalSales = this.myOrders.length;
    this.stats.pendingOrders = this.myOrders.filter(order => 
      order.status === 'Pending' || order.status === 'Processing'
    ).length;
    
    // Calculer le revenu RÉEL (seulement mes produits)
    const myProductIds = new Set(this.myProducts.map(p => p.id));
    
    this.stats.totalRevenue = this.myOrders.reduce((total, order) => {
      if (!order.items) return total;
      
      // Sommer seulement mes produits dans cette commande
      const myRevenue = order.items
        .filter((item: any) => myProductIds.has(item.productId))
        .reduce((sum: number, item: any) => {
          const itemTotal = item.totalPrice || (item.unitPrice * item.quantity) || 0;
          console.log(`Item ${item.productId}: ${itemTotal}€`);
          return sum + itemTotal;
        }, 0);
      
      console.log(`Commande ${order.id}: Mon revenu = ${myRevenue}€`);
      return total + myRevenue;
    }, 0);
    
    console.log('Stats finales:', this.stats);
  }

  
  getStatusClass(status: string): string {
    switch(status) {
      case 'Pending': return 'badge bg-warning';
      case 'Processing': return 'badge bg-info';
      case 'InProduction': return 'badge bg-primary';
      case 'Ready': return 'badge bg-success';
      case 'Shipped': return 'badge bg-dark';
      case 'Delivered': return 'badge bg-success';
      case 'Cancelled': return 'badge bg-danger';
      default: return 'badge bg-secondary';
    }
  }

  getStatusText(status: string): string {
    switch(status) {
      case 'Pending': return 'En attente';
      case 'Processing': return 'En préparation';
      case 'InProduction': return 'En production';
      case 'Ready': return 'Prêt à expédier';
      case 'Shipped': return 'Expédiée';
      case 'Delivered': return 'Livrée';
      case 'Cancelled': return 'Annulée';
      default: return status;
    }
  }

  toggleProductAvailability(product: any) {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });

    const updatedProduct = {
      ...product,
      isAvailable: !product.isAvailable
    };

    this.http.put(`http://localhost:5076/api/Products/${product.id}`, updatedProduct, { headers })
      .subscribe({
        next: () => {
          product.isAvailable = !product.isAvailable;
        },
        error: (error) => {
          console.error('Error updating product:', error);
        }
      });
  }

  updateOrderStatus(orderId: number, newStatus: string) {
    const token = this.authService.getToken();
    if (!token) return;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });

    this.updatingOrderId = orderId;
    
    this.http.put(`http://localhost:5076/api/Orders/${orderId}/status`, 
      { status: newStatus }, 
      { headers }
    ).subscribe({
      next: () => {
        console.log(`Commande ${orderId} mise à jour : ${newStatus}`);
        this.loadDashboardData();
        this.updatingOrderId = null;
      },
      error: (error) => {
        console.error('Error updating order status:', error);
        alert('Erreur lors de la mise à jour du statut');
        this.updatingOrderId = null;
      }
    });
  }

  canStartProduction(order: any): boolean {
    return order.status === 'Pending';
  }

  canMarkAsReady(order: any): boolean {
    return order.status === 'Processing' || order.status === 'InProduction';
  }

  canShip(order: any): boolean {
    return order.status === 'Ready' || order.status === 'Processing';
  }

  isUpdating(orderId: number): boolean {
    return this.updatingOrderId === orderId;
  }
}
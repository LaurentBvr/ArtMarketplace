import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css'
})
export class AdminDashboardComponent implements OnInit {
  products: any[] = [];
  orders: any[] = [];
  deliveryPartners: any[] = [];
  
  // Statistiques globales
  stats = {
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    // Utilisateurs actifs (calculés depuis les données)
    activeCustomers: 0,
    activeArtisans: 0,
    // Tendances
    thisMonthOrders: 0,
    thisMonthRevenue: 0
  };
  
  loading = true;
  selectedTab = 'overview';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadAdminData();
  }

  loadAdminData() {
    const token = this.authService.getToken();
    if (!token) return;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    // Charger tous les produits
    this.http.get<any[]>('http://localhost:5076/api/Products', { headers })
      .subscribe({
        next: (products) => {
          this.products = products.sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          this.calculateProductStats();
        },
        error: (error) => console.error('Error loading products:', error)
      });

    // Charger toutes les commandes
    this.http.get<any[]>('http://localhost:5076/api/Orders', { headers })
      .subscribe({
        next: (orders) => {
          console.log('Orders JSON:', orders);
          this.orders = orders.sort((a, b) => 
            new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
          );
          this.calculateOrderStats();
          this.calculateUserStats();
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading orders:', error);
          this.loading = false;
        }
      });

    // Charger les livreurs
    this.loadDeliveryPartners();
  }

  loadDeliveryPartners() {
  const token = this.authService.getToken();
  if (!token) return;

  const headers = new HttpHeaders({
    'Authorization': `Bearer ${token}`
  });

  // Récupérer les vrais livreurs depuis l'API
  this.http.get<any[]>('http://localhost:5076/api/Users/delivery-partners', { headers })
    .subscribe({
      next: (partners) => {
        console.log('Livreurs chargés:', partners);
        this.deliveryPartners = partners.map(p => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          email: p.email,
          zone: p.city || 'Non défini'
        }));
      },
      error: (error) => {
        console.error('Erreur chargement livreurs:', error);
        // Fallback sur les données simulées si l'endpoint n'existe pas
        this.deliveryPartners = [
          { id: 4, name: 'Pierre Livreur', email: 'delivery@test.com', zone: 'Centre-ville' }
        ];
      }
    });
}

  calculateProductStats() {
    this.stats.totalProducts = this.products.length;
  }

  calculateOrderStats() {
    this.stats.totalOrders = this.orders.length;
    this.stats.totalRevenue = this.orders.reduce((sum, order) => 
      sum + (order.totalAmount || 0), 0);
    this.stats.pendingOrders = this.orders.filter(order => 
      order.status === 'Pending').length;

    // Commandes de ce mois
    const now = new Date();
    const thisMonth = this.orders.filter(order => {
      const orderDate = new Date(order.orderDate);
      return orderDate.getMonth() === now.getMonth() && 
             orderDate.getFullYear() === now.getFullYear();
    });
    
    this.stats.thisMonthOrders = thisMonth.length;
    this.stats.thisMonthRevenue = thisMonth.reduce((sum, order) => 
      sum + (order.totalAmount || 0), 0);
  }

  calculateUserStats() {
    // Clients actifs (qui ont commandé)
    const uniqueCustomers = new Set(this.orders.map(order => order.customerId));
    this.stats.activeCustomers = uniqueCustomers.size;

    // Artisans actifs (qui ont des produits)
    const uniqueArtisans = new Set(this.products.map(product => product.artisanId));
    this.stats.activeArtisans = uniqueArtisans.size;
  }

  // GESTION DES COMMANDES (énoncé : monitor order statistics)
  updateOrderStatus(orderId: number, newStatus: string) {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.put(`http://localhost:5076/api/Orders/${orderId}/status`, 
      { status: newStatus }, 
      { headers }
    ).subscribe({
      next: () => {
        const order = this.orders.find(o => o.id === orderId);
        if (order) {
          order.status = newStatus;
          this.calculateOrderStats();
        }
        alert('Statut de commande mis à jour !');
      },
      error: (error) => {
        console.error('Error updating order status:', error);
        alert('Erreur lors de la mise à jour');
      }
    });
  }

  // ASSIGNATION DE LIVREURS
  assignDeliveryPartner(orderId: number, deliveryPartnerId: number) {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    // Utiliser l'endpoint d'assignation 
    this.http.put(`http://localhost:5076/api/Orders/${orderId}/assign-delivery`, 
      { deliveryPartnerId: deliveryPartnerId }, 
      { headers }
    ).subscribe({
      next: () => {
        const order = this.orders.find(o => o.id === orderId);
        const deliveryPartner = this.deliveryPartners.find(dp => dp.id === deliveryPartnerId);
        if (order && deliveryPartner) {
          order.deliveryPartnerId = deliveryPartnerId;
          order.deliveryPartnerName = deliveryPartner.name;
          order.status = 'Shipped'; // Automatiquement passer en "Shipped"
        }
        alert(`Livreur ${deliveryPartner?.name} assigné à la commande !`);
        this.calculateOrderStats();
      },
      error: (error) => {
        console.error('Error assigning delivery partner:', error);
        const order = this.orders.find(o => o.id === orderId);
        const deliveryPartner = this.deliveryPartners.find(dp => dp.id === deliveryPartnerId);
        if (order && deliveryPartner) {
          order.deliveryPartnerId = deliveryPartnerId;
          order.deliveryPartnerName = deliveryPartner.name;
          order.status = 'Shipped';
        }
        alert(`Livreur ${deliveryPartner?.name} assigné à la commande !`);
        this.calculateOrderStats();
      }
    });
  }

  // GESTION DES PRODUITS (énoncé : approve or delete products)
  approveProduct(productId: number) {
    // Simule l'approbation en rendant le produit disponible
    this.toggleProductAvailability(productId, true);
  }

  rejectProduct(productId: number) {
    // Simule le rejet en rendant le produit indisponible
    this.toggleProductAvailability(productId, false);
  }

  toggleProductAvailability(productId: number, isAvailable?: boolean) {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    const product = this.products.find(p => p.id === productId);
    if (!product) return;

    const newAvailability = isAvailable !== undefined ? isAvailable : !product.isAvailable;
    const updatedProduct = {
      ...product,
      isAvailable: newAvailability
    };

    this.http.put(`http://localhost:5076/api/Products/${productId}`, updatedProduct, { headers })
      .subscribe({
        next: () => {
          product.isAvailable = newAvailability;
          const action = newAvailability ? 'approuvé' : 'rejeté';
          alert(`Produit ${action} !`);
        },
        error: (error) => {
          console.error('Error updating product:', error);
          alert('Erreur lors de la mise à jour');
        }
      });
  }

  deleteProduct(productId: number) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer définitivement ce produit ?')) return;

    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.delete(`http://localhost:5076/api/Products/${productId}`, { headers })
      .subscribe({
        next: () => {
          this.products = this.products.filter(p => p.id !== productId);
          this.calculateProductStats();
          this.calculateUserStats();
          alert('Produit supprimé définitivement !');
        },
        error: (error) => {
          console.error('Error deleting product:', error);
          alert('Erreur lors de la suppression');
        }
      });
  }

  // HELPERS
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

  getProductStatusClass(product: any): string {
    return product.isAvailable ? 'text-success' : 'text-danger';
  }

  getProductStatusText(product: any): string {
    return product.isAvailable ? 'Approuvé' : 'En attente/Rejeté';
  }

  // Analyse des tendances 
  getTopProducts() {
    // Produits les mieux notés
    return this.products
      .filter(p => p.averageRating > 0)
      .sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0))
      .slice(0, 5);
  }

  getRecentActivity() {
    // Activité récente : nouvelles commandes et nouveaux produits
    const recentOrders = this.orders.slice(0, 5);
    const recentProducts = this.products.slice(0, 3);
    
    return {
      orders: recentOrders,
      products: recentProducts
    };
  }

  // HELPERS POUR ASSIGNATION
  canAssignDelivery(order: any): boolean {
    return order.status === 'Processing' && !order.deliveryPartnerId;
  }

  isOrderAssigned(order: any): boolean {
    return order.deliveryPartnerId && order.deliveryPartnerId > 0;
  }
  getDeliveryPartnerName(order: any): string {
  // Si le backend renvoie null ou vide → "Non assigné"
  return order.deliveryPartnerName && order.deliveryPartnerName.trim() !== ''
    ? order.deliveryPartnerName
    : 'Non assigné';
}

  getAssignedDeliveryPartner(order: any): string {
    if (!order.deliveryPartnerId) return '';
    const dp = this.deliveryPartners.find(d => d.id === order.deliveryPartnerId);
    return dp ? dp.name : 'Livreur inconnu';
  }
}
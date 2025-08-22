import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-delivery-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './delivery-dashboard.html',
  styleUrl: './delivery-dashboard.css'
})
export class DeliveryDashboardComponent implements OnInit {
  assignedOrders: any[] = [];
  deliveryStats = {
    totalAssigned: 0,
    pendingPickup: 0,
    inTransit: 0,
    delivered: 0,
    todayDeliveries: 0
  };
  loading = true;
  selectedTab = 'assigned';
  deliveryPartnerId: number = 0;

  // Statuts de livraison possibles
  deliveryStatuses = [
    { value: 'Assigned', label: 'Assignée', color: 'secondary' },
    { value: 'Picked Up', label: 'Récupérée', color: 'info' },
    { value: 'In Transit', label: 'En transit', color: 'warning' },
    { value: 'Out for Delivery', label: 'En cours de livraison', color: 'primary' },
    { value: 'Delivered', label: 'Livrée', color: 'success' },
    { value: 'Failed Delivery', label: 'Échec livraison', color: 'danger' }
  ];

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadDeliveryData();
  }

  loadDeliveryData() {
    const token = this.authService.getToken();
    if (!token) {
      console.error('Pas de token!');
      return;
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    const payload = JSON.parse(atob(token.split('.')[1]));
    this.deliveryPartnerId = parseInt(payload.nameid);
    
    console.log('ID Livreur:', this.deliveryPartnerId);

    // Charger toutes les commandes
    this.http.get<any[]>('http://localhost:5076/api/Orders', { headers })
      .subscribe({
        next: (allOrders) => {
          console.log('Commandes reçues de l\'API:', allOrders);
          
          // Filtrer et mapper les commandes
          this.assignedOrders = allOrders
            .filter(order => {
              // Inclure les commandes livrables ET les commandes déjà livrées par ce livreur
              const isDeliverable = ['Processing', 'Shipped', 'InTransit'].includes(order.status);
              const wasDeliveredByMe = order.status === 'Delivered';
              
              return isDeliverable || wasDeliveredByMe;
            })
            .map(order => {
              // Enrichir chaque commande avec les infos de livraison
              const enrichedOrder = {
                ...order,
                // Mapper le statut de commande vers statut de livraison
                deliveryStatus: this.getDeliveryStatusFromOrder(order),
                estimatedDelivery: order.estimatedDelivery || this.getEstimatedDelivery(),
                customerAddress: order.shippingAddress || order.customerAddress || 'Adresse non fournie',
                customerPhone: order.customerPhone || 'Non renseigné',
                customerName: order.customerName || `Client #${order.customerId}`,
                customerEmail: order.customerEmail,
                // Si la commande est livrée, on suppose qu'elle l'a été aujourd'hui (ou on garde la date si elle existe)
                deliveryDate: order.status === 'Delivered' ? (order.deliveryDate || new Date().toISOString()) : null
              };
              
              return enrichedOrder;
            });

          console.log('Commandes après filtrage et mapping:', this.assignedOrders);
          
          
          // Charger les détails de chaque commande pour avoir l'adresse complète
        this.assignedOrders.forEach(order => {
        // Toujours charger les détails pour avoir les infos complètes
        console.log(`Chargement des détails pour commande ${order.id}`);
        this.loadOrderDetails(order.id);
});
          
          this.calculateDeliveryStats();
          this.loading = false;
        },
        error: (error) => {
          console.error('Erreur lors du chargement des commandes:', error);
          this.loading = false;
        }
      });
  }

  // Charger les détails complets d'une commande
  loadOrderDetails(orderId: number): void {
  console.log(`Tentative de chargement des détails pour commande ${orderId}`);
  
  const token = this.authService.getToken();
  const headers = new HttpHeaders({
    'Authorization': `Bearer ${token}`
  });

  this.http.get<any>(`http://localhost:5076/api/Orders/${orderId}`, { headers })
    .subscribe({
      next: (orderDetail) => {
        console.log(`✅ Détails reçus pour commande ${orderId}:`, orderDetail);
        
        const index = this.assignedOrders.findIndex(o => o.id === orderId);
        if (index !== -1) {
          // Mettre à jour avec les vraies infos
          this.assignedOrders[index] = {
            ...this.assignedOrders[index],
            customerAddress: orderDetail.shippingAddress || 'Adresse non fournie',
            shippingAddress: orderDetail.shippingAddress,
            customerPhone: orderDetail.customerPhone || 'Non renseigné',
            customerEmail: orderDetail.customerEmail,
            items: orderDetail.items || []
          };
          
          console.log(`Commande ${orderId} mise à jour:`, this.assignedOrders[index]);
        }
      },
      error: (error) => {
        console.error(`❌ Erreur chargement détails commande ${orderId}:`, error);
      }
    });
}

  // Mapper le statut de commande vers statut de livraison
  getDeliveryStatusFromOrder(order: any): string {
    // Si la commande a déjà un deliveryStatus, on le garde
    if (order.deliveryStatus) {
      return order.deliveryStatus;
    }
    
    // Sinon, on mappe depuis le statut de commande
    switch(order.status) {
      case 'Processing':
        return 'Assigned';
      case 'Shipped':
        return 'Picked Up';
      case 'InTransit':
        return 'In Transit';
      case 'Delivered':
        return 'Delivered';
      default:
        return 'Assigned';
    }
  }

  calculateDeliveryStats() {
    this.deliveryStats.totalAssigned = this.assignedOrders.length;
    
    this.deliveryStats.pendingPickup = this.assignedOrders.filter(order => 
      order.deliveryStatus === 'Assigned' || order.status === 'Processing'
    ).length;
    
    this.deliveryStats.inTransit = this.assignedOrders.filter(order => 
      order.deliveryStatus === 'In Transit' || 
      order.deliveryStatus === 'Picked Up' ||
      order.status === 'InTransit'
    ).length;
    
    // Compter les commandes livrées
    this.deliveryStats.delivered = this.assignedOrders.filter(order => 
      order.deliveryStatus === 'Delivered' || order.status === 'Delivered'
    ).length;
    
    // Livraisons d'aujourd'hui
    const today = new Date().toDateString();
    this.deliveryStats.todayDeliveries = this.assignedOrders.filter(order => {
      if (order.status === 'Delivered' || order.deliveryStatus === 'Delivered') {
        const deliveryDate = order.deliveryDate || order.orderDate;
        return new Date(deliveryDate).toDateString() === today;
      }
      return false;
    }).length;
  }

  updateDeliveryStatus(orderId: number, newDeliveryStatus: string) {
    const order = this.assignedOrders.find(o => o.id === orderId);
    if (!order) return;

    // Mettre à jour localement
    order.deliveryStatus = newDeliveryStatus;
    
    // Mapper vers le statut de commande approprié
    let orderStatus = order.status;
    switch(newDeliveryStatus) {
      case 'Picked Up':
        orderStatus = 'Shipped';
        break;
      case 'In Transit':
      case 'Out for Delivery':
        orderStatus = 'InTransit';
        break;
      case 'Delivered':
        orderStatus = 'Delivered';
        order.deliveryDate = new Date().toISOString();
        break;
      case 'Failed Delivery':
        // On laisse le statut actuel ou on met "Shipped" pour réessayer
        orderStatus = 'Shipped';
        break;
    }

    // Mettre à jour le statut côté serveur
    this.updateOrderStatus(orderId, orderStatus);
    
    // Recalculer les stats
    this.calculateDeliveryStats();
    
    // Message de confirmation
    const statusLabel = this.getStatusLabel(newDeliveryStatus);
    console.log(`Statut de livraison mis à jour: Commande ${orderId} -> ${statusLabel}`);
    
    if (newDeliveryStatus === 'Delivered') {
      alert(`✅ Livraison effectuée avec succès !`);
      setTimeout(() => this.loadDeliveryData(), 500);
    } else {
      alert(`Statut mis à jour : ${statusLabel}`);
    }
  }

  updateOrderStatus(orderId: number, newStatus: string) {
    const token = this.authService.getToken();
    if (!token) return;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });

    const statusUpdate = { status: newStatus };

    this.http.put(`http://localhost:5076/api/Orders/${orderId}/status`, 
      statusUpdate, 
      { headers }
    ).subscribe({
      next: () => {
        const order = this.assignedOrders.find(o => o.id === orderId);
        if (order) {
          order.status = newStatus;
        }
        console.log(`Statut de commande mis à jour: ${orderId} -> ${newStatus}`);
        
      this.loadDeliveryData();  
      },
      error: (error) => {
        console.error('Erreur mise à jour statut commande:', error);
        alert('Erreur lors de la mise à jour du statut');
      }
    });
  }

  getEstimatedDelivery(): string {
    const today = new Date();
    const deliveryDate = new Date(today);
    deliveryDate.setDate(today.getDate() + 2);
    return deliveryDate.toISOString().split('T')[0];
  }

  getStatusClass(deliveryStatus: string): string {
    const status = this.deliveryStatuses.find(s => s.value === deliveryStatus);
    return status ? `badge bg-${status.color}` : 'badge bg-secondary';
  }

  getStatusLabel(deliveryStatus: string): string {
    const status = this.deliveryStatuses.find(s => s.value === deliveryStatus);
    return status ? status.label : deliveryStatus;
  }

  getNextStatus(currentStatus: string): string[] {
    switch(currentStatus) {
      case 'Assigned':
        return ['Picked Up'];
      case 'Picked Up':
        return ['In Transit'];
      case 'In Transit':
        return ['Out for Delivery'];
      case 'Out for Delivery':
        return ['Delivered', 'Failed Delivery'];
      default:
        return [];
    }
  }

  canUpdateStatus(deliveryStatus: string): boolean {
    return !['Delivered', 'Failed Delivery'].includes(deliveryStatus);
  }

  getUrgencyClass(order: any): string {
    if (!order.estimatedDelivery) return '';
    
    const today = new Date();
    const estimated = new Date(order.estimatedDelivery);
    const diffDays = Math.ceil((estimated.getTime() - today.getTime()) / (1000 * 3600 * 24));
    
    if (diffDays < 0) return 'border-danger';
    if (diffDays === 0) return 'border-warning';
    if (diffDays === 1) return 'border-info';
    return '';
  }

  formatAddress(address: string): string {
    return address || 'Adresse non fournie';
  }

  getOrdersByStatus(status: string) {
    return this.assignedOrders.filter(order => order.deliveryStatus === status);
  }
}
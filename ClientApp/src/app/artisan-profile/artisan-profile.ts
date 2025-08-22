import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-artisan-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './artisan-profile.html',
  styleUrl: './artisan-profile.css'
})
export class ArtisanProfileComponent implements OnInit {
  profile = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'Belgique'
  };

  artisticProfile = {
    bio: '',
    specialties: [] as string[],
    experience: '',
    workshop: '',
    techniques: '',
    inspiration: '',
    website: '',
    socialMedia: {
      instagram: '',
      facebook: '',
      portfolio: ''
    }
  };

  availableSpecialties = [
    'Poterie', 'Céramique', 'Bijouterie', 'Peinture', 'Sculpture',
    'Textile', 'Travail du bois', 'Maroquinerie', 'Verrerie', 
    'Métallurgie', 'Broderie', 'Autre'
  ];

  myProducts: any[] = [];
  stats = {
    totalProducts: 0,
    totalSales: 0,
    averageRating: 0,
    totalRevenue: 0
  };

  originalProfile = { ...this.profile };
  originalArtisticProfile = { ...this.artisticProfile };
  loading = true;
  saving = false;
  activeTab = 'personal';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadProfile();
    this.loadArtisticData();
  }

  loadProfile() {
    const token = this.authService.getToken();
    if (!token) return;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.get<any>('http://localhost:5076/api/Users/profile', { headers })
      .subscribe({
        next: (data) => {
          this.profile = {
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            phone: data.phoneNumber,
            address: data.address,
            city: data.city,
            postalCode: data.postalCode,
            country: data.country || 'Belgique'
          };
          this.originalProfile = { ...this.profile };
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading profile:', error);
          this.loading = false;
        }
      });
  }

  loadArtisticData() {
    // Simuler le chargement du profil artistique
    // En réalité, il faudrait un endpoint spécialisé
    setTimeout(() => {
      // Charger depuis localStorage ou API
      const saved = localStorage.getItem('artisan_artistic_profile');
      if (saved) {
        this.artisticProfile = { ...this.artisticProfile, ...JSON.parse(saved) };
      }
      this.originalArtisticProfile = { ...this.artisticProfile };
      this.loadMyProducts();
    }, 500);
  }

  loadMyProducts() {
    const token = this.authService.getToken();
    if (!token) return;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    // Récupérer l'ID artisan depuis le token
    const payload = JSON.parse(atob(token.split('.')[1]));
    const artisanId = parseInt(payload.nameid);

    this.http.get<any[]>(`http://localhost:5076/api/Products/artisan/${artisanId}`, { headers })
      .subscribe({
        next: (products) => {
          this.myProducts = products;
          this.calculateStats();
        },
        error: (error) => {
          console.error('Error loading products:', error);
        }
      });
  }

  calculateStats() {
  const token = this.authService.getToken();
  if (!token) return;

  const headers = new HttpHeaders({
    'Authorization': `Bearer ${token}`
  });

  const payload = JSON.parse(atob(token.split('.')[1]));
  const artisanId = parseInt(payload.nameid);

  // Statistiques des produits
  this.stats.totalProducts = this.myProducts.length;
  
  // Note moyenne (seulement produits notés)
  const productsWithRating = this.myProducts.filter(p => p.averageRating && p.averageRating > 0);
  if (productsWithRating.length > 0) {
    const totalRating = productsWithRating.reduce((sum, product) => 
      sum + product.averageRating, 0);
    this.stats.averageRating = totalRating / productsWithRating.length;
  } else {
    this.stats.averageRating = 0;
  }

  // Charger les VRAIES commandes
  this.http.get<any[]>('http://localhost:5076/api/Orders', { headers })
    .subscribe({
      next: (allOrders) => {
        // Pour chaque commande, charger les détails
        const detailPromises = allOrders.map(order => 
          this.loadOrderDetail(order.id, headers)
        );
        
        Promise.all(detailPromises).then(detailedOrders => {
          const validOrders = detailedOrders.filter(o => o !== null);
          const myProductIds = new Set(this.myProducts.map(p => p.id));
          
          // Filtrer mes commandes
          const myOrders = validOrders.filter(order => {
            if (!order.items) return false;
            return order.items.some((item: any) => myProductIds.has(item.productId));
          });
          
          // Calculer les VRAIES stats
          this.stats.totalSales = myOrders.length;
          
          // Calculer MON revenu réel
          this.stats.totalRevenue = myOrders.reduce((total, order) => {
            if (!order.items) return total;
            
            const myRevenue = order.items
              .filter((item: any) => myProductIds.has(item.productId))
              .reduce((sum: number, item: any) => {
                return sum + (item.totalPrice || item.unitPrice * item.quantity || 0);
              }, 0);
            
            return total + myRevenue;
          }, 0);
        });
      },
      error: (error) => console.error('Error loading orders:', error)
    });
}

// Ajoutez cette méthode helper
loadOrderDetail(orderId: number, headers: HttpHeaders): Promise<any> {
  return new Promise((resolve) => {
    this.http.get<any>(`http://localhost:5076/api/Orders/${orderId}`, { headers })
      .subscribe({
        next: (orderDetail) => resolve(orderDetail),
        error: (error) => {
          console.error(`Error loading order ${orderId}:`, error);
          resolve(null);
        }
      });
  });
}

  hasPersonalChanges(): boolean {
    return JSON.stringify(this.profile) !== JSON.stringify(this.originalProfile);
  }

  hasArtisticChanges(): boolean {
    return JSON.stringify(this.artisticProfile) !== JSON.stringify(this.originalArtisticProfile);
  }

  saveProfile() {
    this.saving = true;
    
    const token = this.authService.getToken();
    if (!token) {
      this.saving = false;
      return;
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });

    const updateData = {
      firstName: this.profile.firstName,
      lastName: this.profile.lastName,
      phoneNumber: this.profile.phone,
      address: this.profile.address,
      city: this.profile.city,
      postalCode: this.profile.postalCode,
      country: this.profile.country
    };

    this.http.put('http://localhost:5076/api/Users/profile', updateData, { headers })
      .subscribe({
        next: (response) => {
          this.originalProfile = { ...this.profile };
          this.saving = false;
          alert('Profil personnel mis à jour avec succès !');
        },
        error: (error) => {
          console.error('Error updating profile:', error);
          this.saving = false;
          alert('Erreur lors de la mise à jour du profil');
        }
      });
  }

  saveArtisticProfile() {
    this.saving = true;
    
    // Sauvegarder le profil artistique localement
    // En réalité, il faudrait un endpoint API spécialisé
    localStorage.setItem('artisan_artistic_profile', JSON.stringify(this.artisticProfile));
    
    setTimeout(() => {
      this.originalArtisticProfile = { ...this.artisticProfile };
      this.saving = false;
      alert('Profil artistique mis à jour avec succès !');
    }, 1000);
  }

  resetProfile() {
    this.profile = { ...this.originalProfile };
  }

  resetArtisticProfile() {
    this.artisticProfile = { ...this.originalArtisticProfile };
  }

  toggleSpecialty(specialty: string) {
    const index = this.artisticProfile.specialties.indexOf(specialty);
    if (index > -1) {
      this.artisticProfile.specialties.splice(index, 1);
    } else {
      this.artisticProfile.specialties.push(specialty);
    }
  }

  isSpecialtySelected(specialty: string): boolean {
    return this.artisticProfile.specialties.includes(specialty);
  }

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  validatePhone(phone: string): boolean {
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
  }

  validateUrl(url: string): boolean {
    if (!url) return true; // URL optionnelle
    const urlRegex = /^https?:\/\/.+/;
    return urlRegex.test(url);
  }

  isPersonalFormValid(): boolean {
    return this.profile.firstName.length > 0 &&
           this.profile.lastName.length > 0 &&
           this.validateEmail(this.profile.email) &&
           (this.profile.phone === '' || this.validatePhone(this.profile.phone));
  }

  isArtisticFormValid(): boolean {
    return this.artisticProfile.bio.length >= 10 &&
           this.artisticProfile.specialties.length > 0 &&
           this.validateUrl(this.artisticProfile.website) &&
           this.validateUrl(this.artisticProfile.socialMedia.instagram) &&
           this.validateUrl(this.artisticProfile.socialMedia.facebook) &&
           this.validateUrl(this.artisticProfile.socialMedia.portfolio);
  }
}
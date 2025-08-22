import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-customer-profile',
  standalone: true,
  imports: [CommonModule, FormsModule,RouterLink],
  templateUrl: './customer-profile.html',
  styleUrl: './customer-profile.css'
})
export class CustomerProfileComponent implements OnInit {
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

  paymentDetails = {
    cardHolderName: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    preferredPayment: 'card'
  };

  originalProfile = { ...this.profile };
  loading = true;
  saving = false;
  activeTab = 'personal';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadProfile();
  }

  loadProfile() {
    const token = this.authService.getToken();
    if (!token) return;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    // Appel API réel vers le nouvel endpoint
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

  hasChanges(): boolean {
    return JSON.stringify(this.profile) !== JSON.stringify(this.originalProfile);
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

    // Appel API réel vers le nouvel endpoint
    this.http.put('http://localhost:5076/api/Users/profile', updateData, { headers })
      .subscribe({
        next: (response) => {
          this.originalProfile = { ...this.profile };
          this.saving = false;
          alert('Profil mis à jour avec succès !');
        },
        error: (error) => {
          console.error('Error updating profile:', error);
          this.saving = false;
          alert('Erreur lors de la mise à jour du profil');
        }
      });
  }

  savePaymentDetails() {
    this.saving = true;
    
    // Simuler l'appel API pour les détails de paiement
    // En réalité : PUT /api/Users/payment-details
    setTimeout(() => {
      this.saving = false;
      alert('Détails de paiement mis à jour avec succès !');
    }, 1000);
  }

  resetProfile() {
    this.profile = { ...this.originalProfile };
  }

  formatCardNumber(event: any) {
    let value = event.target.value.replace(/\s/g, '');
    let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
    this.paymentDetails.cardNumber = formattedValue;
  }

  formatExpiryDate(event: any) {
    let value = event.target.value.replace(/\D/g, '');
    if (value.length >= 2) {
      value = value.substring(0, 2) + '/' + value.substring(2, 4);
    }
    this.paymentDetails.expiryDate = value;
  }

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  validatePhone(phone: string): boolean {
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
  }

  isFormValid(): boolean {
    return this.profile.firstName.length > 0 &&
           this.profile.lastName.length > 0 &&
           this.validateEmail(this.profile.email) &&
           (this.profile.phone === '' || this.validatePhone(this.profile.phone));
  }
}
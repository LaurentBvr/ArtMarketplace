import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CartService } from '../services/cart';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class CheckoutComponent implements OnInit {
  items: any[] = [];
  shippingAddress: string = '';
  notes: string = '';
  errorMessage: string = '';
  
  constructor(
    private cartService: CartService,
    private authService: AuthService,
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit() {
    this.items = this.cartService.getItems();
    if (this.items.length === 0) {
      this.router.navigate(['/cart']);
    }
  }

  getTotalPrice(): number {
    return this.cartService.getTotalPrice();
  }

  placeOrder() {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    const orderData = {
      shippingAddress: this.shippingAddress,
      notes: this.notes,
      items: this.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity
      }))
    };

    this.http.post('http://localhost:5076/api/Orders', orderData, { headers })
      .subscribe({
        next: (response: any) => {
          console.log('Order placed:', response);
          this.cartService.clearCart();
          alert('Commande passée avec succès !');
          this.router.navigate(['/products']);
        },
        error: (error) => {
          console.error('Error placing order:', error);
          if (error.error && typeof error.error === 'string') {
            this.errorMessage = error.error;
          } else {
            this.errorMessage = 'Erreur lors de la commande. Vérifiez le stock disponible.';
          }
        }
      });
  }
}
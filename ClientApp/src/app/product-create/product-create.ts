import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-product-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-create.html',
  styleUrl: './product-create.css'
})
export class ProductCreateComponent {
  product = {
    name: '',
    description: '',
    price: 0,
    category: '',
    imageUrl: '',
    stockQuantity: 0
  };
  
  successMessage = '';
  errorMessage = '';

  constructor(
    private http: HttpClient,
    private router: Router,
    private authService: AuthService
  ) {}

  onSubmit() {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.post('http://localhost:5076/api/Products', this.product, { headers })
      .subscribe({
        next: (response) => {
          console.log('Product created:', response);
          this.successMessage = 'Produit créé avec succès!';
          setTimeout(() => {
            this.router.navigate(['/products']);
          }, 2000);
        },
        error: (error) => {
          console.error('Error creating product:', error);
          this.errorMessage = 'Erreur lors de la création du produit';
        }
      });
  }
}
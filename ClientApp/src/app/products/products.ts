import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';
import { CartService } from '../services/cart';
import { FavoritesService } from '../services/favorites';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class ProductsComponent implements OnInit {
  products: any[] = [];

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private cartService: CartService,
    private favoritesService: FavoritesService 
  ) {}

  ngOnInit() {
    this.loadProducts();
    // Charger les favoris si connecté
    if (this.authService.isLoggedIn()) {
      this.favoritesService.loadFavorites();
    }
  }

  loadProducts() {
    this.http.get<any[]>('http://localhost:5076/api/Products').subscribe({
      next: (data) => {
        this.products = data;
        console.log('Products loaded:', data);
      },
      error: (error) => {
        console.error('Error loading products:', error);
      }
    });
  }

  addToCart(product: any) {
  // Vérifier le stock
  console.log('Produit:', product);  
  console.log('Stock disponible:', product.stockQuantity);  
  if (!product.stockQuantity || product.stockQuantity === 0) {
    alert('❌ Désolé, ce produit est en rupture de stock !');
    return;
  }

  const cartItem = {
    productId: product.id,
    name: product.name,
    price: product.price,
    quantity: 1,  
    imageUrl: product.imageUrl,
    stockQuantity: product.stockQuantity  
  };

  this.cartService.addToCart(cartItem);
  alert(`✅ ${product.name} ajouté au panier !`);
}

  
  isFavorite(productId: number): boolean {
    return this.favoritesService.isFavorite(productId);
  }

  toggleFavorite(product: any, event?: Event): void {
    // Empêcher la propagation du clic
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    if (!this.authService.isLoggedIn()) {
      alert('Veuillez vous connecter pour ajouter aux favoris');
      return;
    }

    this.favoritesService.toggleFavorite(product.id).subscribe({
      next: (response) => {
        const action = this.isFavorite(product.id) ? 'retiré des' : 'ajouté aux';
        console.log(`Produit ${action} favoris`);
      },
      error: (error) => {
        console.error('Erreur favoris:', error);
        alert('Erreur lors de la gestion des favoris');
      }
    });
  }

  // Optionnel : méthode pour obtenir la classe du bouton cœur
  getHeartClass(productId: number): string {
    return this.isFavorite(productId) ? 'bi bi-heart-fill text-danger' : 'bi bi-heart';
  }
}
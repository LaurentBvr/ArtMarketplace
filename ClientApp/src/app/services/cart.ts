import { Injectable } from '@angular/core';
import { AuthService } from './auth';

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  stockQuantity?: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private items: CartItem[] = [];

  constructor(private authService: AuthService) {
    this.loadCartForCurrentUser();
  }

  private getCartKey(): string {
    const token = this.authService.getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return `cart_user_${payload.nameid}`;
      } catch (error) {
        console.error('Error parsing token:', error);
        return 'cart_anonymous';
      }
    }
    return 'cart_anonymous';
  }

  private loadCartForCurrentUser(): void {
    const cartKey = this.getCartKey();
    const savedCart = localStorage.getItem(cartKey);
    if (savedCart) {
      try {
        this.items = JSON.parse(savedCart);
      } catch (error) {
        console.error('Error loading cart:', error);
        this.items = [];
      }
    } else {
      this.items = [];
    }
  }

  private saveCart(): void {
  const cartKey = this.getCartKey();
  console.log('📦 Sauvegarde du panier:', this.items);
  console.log('🔑 Clé utilisée:', cartKey);
  
  // Vérifier chaque item
  this.items.forEach(item => {
    console.log('Item:', item.name, 'Stock:', item.stockQuantity);
  });
  
  localStorage.setItem(cartKey, JSON.stringify(this.items));
  
  // Vérification sans parsing
  const saved = localStorage.getItem(cartKey);
  console.log('✅ Dans localStorage (raw):', saved);
}

  addToCart(item: CartItem): void {
  console.log('🛒 Item reçu dans cart.service:', item);  
  
  if (!this.authService.isLoggedIn()) {
    alert('Veuillez vous connecter pour ajouter des produits au panier');
    return;
  }

  const existingItem = this.items.find(i => i.productId === item.productId);
  
  if (existingItem) {
    const newQuantity = existingItem.quantity + item.quantity;
    if (item.stockQuantity && newQuantity > item.stockQuantity) {
      existingItem.quantity = item.stockQuantity;
      alert(`⚠️ Stock limité à ${item.stockQuantity} exemplaires`);
    } else {
      existingItem.quantity = newQuantity;
    }
    existingItem.stockQuantity = item.stockQuantity;
  } else {
    console.log('🆕 Nouvel item ajouté:', {  
      productId: item.productId,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      imageUrl: item.imageUrl,
      stockQuantity: item.stockQuantity
    });
    
    this.items.push({
      productId: item.productId,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      imageUrl: item.imageUrl,
      stockQuantity: item.stockQuantity
    });
  }
  
  this.saveCart();
  console.log('💾 Panier sauvegardé:', this.items);  
}

  getItems(): CartItem[] {
    return this.items;
  }

  removeItem(productId: number): void {
    this.items = this.items.filter(item => item.productId !== productId);
    this.saveCart();
  }

  // MÉTHODE MODIFIÉE pour vérifier le stock
  updateQuantity(productId: number, quantity: number): void {
    const item = this.items.find(item => item.productId === productId);
    if (item) {
      // Vérifier le stock maximum
      if (item.stockQuantity && quantity > item.stockQuantity) {
        item.quantity = item.stockQuantity;
        alert(`⚠️ Maximum ${item.stockQuantity} exemplaires disponibles`);
      } else if (quantity <= 0) {
        this.removeItem(productId);
      } else {
        item.quantity = quantity;
      }
      this.saveCart();
    }
  }

  getTotalPrice(): number {
    return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
  }

  getTotalItems(): number {
    return this.items.reduce((total, item) => total + item.quantity, 0);
  }

  clearCart(): void {
    this.items = [];
    this.saveCart();
  }

  clearCartOnLogout(): void {
    const cartKey = this.getCartKey();
    localStorage.removeItem(cartKey);
    this.items = [];
  }

  refreshCartForUser(): void {
    this.loadCartForCurrentUser();
  }

  cleanupOldCarts(): void {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith('cart_user_') || key === 'cart_anonymous') {
        const savedData = localStorage.getItem(key);
        if (savedData) {
          try {
            JSON.parse(savedData);
          } catch (error) {
            localStorage.removeItem(key);
          }
        }
      }
    });
  }
}
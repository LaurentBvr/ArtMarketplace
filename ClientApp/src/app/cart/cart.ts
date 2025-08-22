import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartService, CartItem } from '../services/cart';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.css'
})
export class CartComponent implements OnInit {
  items: CartItem[] = [];

  constructor(private cartService: CartService) {}

  ngOnInit() {
    this.items = this.cartService.getItems();
  }

  updateQuantity(productId: number, event: any) {
    const quantity = parseInt(event.target.value);
    const item = this.items.find(i => i.productId === productId);
    
    // Vérifier le stock
    if (item && item.stockQuantity) {
      if (quantity > item.stockQuantity) {
        alert(`⚠️ Seulement ${item.stockQuantity} exemplaires disponibles`);
        event.target.value = item.stockQuantity;
        this.cartService.updateQuantity(productId, item.stockQuantity);
      } else if (quantity < 1) {
        event.target.value = 1;
        this.cartService.updateQuantity(productId, 1);
      } else {
        this.cartService.updateQuantity(productId, quantity);
      }
    } else {
      this.cartService.updateQuantity(productId, quantity);
    }
    
    this.items = this.cartService.getItems();
  }

  increaseQuantity(item: CartItem) {
    if (item.stockQuantity && item.quantity >= item.stockQuantity) {
      alert(`⚠️ Stock limité : maximum ${item.stockQuantity} exemplaires disponibles`);
      return;
    }
    this.cartService.updateQuantity(item.productId, item.quantity + 1);
    this.items = this.cartService.getItems();
  }

  decreaseQuantity(item: CartItem) {
    if (item.quantity > 1) {
      this.cartService.updateQuantity(item.productId, item.quantity - 1);
      this.items = this.cartService.getItems();
    }
  }

  removeItem(productId: number) {
    this.cartService.removeItem(productId);
    this.items = this.cartService.getItems();
  }

  getTotalPrice(): number {
    return this.cartService.getTotalPrice();
  }

  clearCart() {
    this.cartService.clearCart();
    this.items = [];
  }
  
  getItemTotal(item: CartItem): number {
    return item.price * item.quantity;
  }

  hasStockIssues(): boolean {
  return this.items.some(item => 
    item.stockQuantity && item.quantity > item.stockQuantity
  );
}
}
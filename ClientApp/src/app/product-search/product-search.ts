import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CartService } from '../services/cart';

@Component({
  selector: 'app-product-search',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './product-search.html',
  styleUrl: './product-search.css'
})
export class ProductSearchComponent implements OnInit {
  products: any[] = [];
  filteredProducts: any[] = [];
  
  // Filtres
  searchTerm: string = '';
  selectedCategory: string = '';
  minPrice: number = 0;
  maxPrice: number = 1000;
  sortBy: string = 'name';
  
  categories = [
    { value: '', label: 'Toutes les catégories' },
    { value: 'Pottery', label: 'Poterie' },
    { value: 'Jewelry', label: 'Bijoux' },
    { value: 'Paintings', label: 'Peintures' },
    { value: 'Textiles', label: 'Textiles' },
    { value: 'Woodwork', label: 'Travail du bois' },
    { value: 'Other', label: 'Autre' }
  ];

  sortOptions = [
    { value: 'name', label: 'Nom (A-Z)' },
    { value: 'price-asc', label: 'Prix croissant' },
    { value: 'price-desc', label: 'Prix décroissant' },
    { value: 'rating', label: 'Mieux notés' },
    { value: 'newest', label: 'Plus récents' }
  ];

  constructor(
    private http: HttpClient,
    private cartService: CartService
  ) {}

  ngOnInit() {
    this.loadProducts();
  }

  loadProducts() {
    this.http.get<any[]>('http://localhost:5076/api/Products')
      .subscribe({
        next: (data) => {
          this.products = data;
          this.filteredProducts = [...data];
          this.applyFilters();
        },
        error: (error) => {
          console.error('Error loading products:', error);
        }
      });
  }

  applyFilters() {
  let filtered = [...this.products];

  // Recherche par terme
  if (this.searchTerm.trim()) {
    const search = this.searchTerm.toLowerCase();
    filtered = filtered.filter(product => {
      const name = product.name?.toLowerCase() || '';
      const description = product.description?.toLowerCase() || '';
      const artisanName = product.artisanName?.toLowerCase() || '';
      
      return name.includes(search) || 
             description.includes(search) || 
             artisanName.includes(search);
    });
  }

  // Filtre par catégorie
  if (this.selectedCategory) {
    filtered = filtered.filter(product => 
      product.category === this.selectedCategory
    );
  }

  // Filtre par prix
  filtered = filtered.filter(product => 
    product.price >= this.minPrice && product.price <= this.maxPrice
  );

  // Tri
  this.sortProducts(filtered);

  this.filteredProducts = filtered;
}

  sortProducts(products: any[]) {
    switch(this.sortBy) {
      case 'name':
        products.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'price-asc':
        products.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        products.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        products.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
        break;
      case 'newest':
        products.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
    }
  }

  onSearchChange() {
    this.applyFilters();
  }

  onFilterChange() {
    this.applyFilters();
  }

  clearFilters() {
    this.searchTerm = '';
    this.selectedCategory = '';
    this.minPrice = 0;
    this.maxPrice = 1000;
    this.sortBy = 'name';
    this.applyFilters();
  }

  addToCart(product: any) {
    this.cartService.addToCart(product);
    alert('Produit ajouté au panier !');
  }
}
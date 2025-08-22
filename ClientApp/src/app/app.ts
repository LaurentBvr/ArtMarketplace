import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth';
import { CartService } from './services/cart';  
import { Router } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent {
  title = 'ClientApp';

  constructor(
    private authService: AuthService,
    private router: Router,
    private cartService: CartService  
  ) {}

  isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  getTotalItems(): number {  // Ajout
    return this.cartService.getTotalItems();
  }
  getUserRole(): string {
  const token = this.authService.getToken();
  if (token) {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.role;
  }
  return '';
}
}
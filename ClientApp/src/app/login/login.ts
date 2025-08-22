import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  email: string = '';
  password: string = '';
  errorMessage: string = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onLogin() {
  this.authService.login(this.email, this.password).subscribe({
    next: (response) => {
      console.log('Login successful', response);
      this.authService.saveToken(response.token);
      // Redirection selon le rôle
      if (response.role === 'DeliveryPartner') {
        this.router.navigate(['/delivery-dashboard']);  
      } else if (response.role === 'Artisan') {
        this.router.navigate(['/artisan-dashboard']);
      } else if (response.role === 'Customer') {
        this.router.navigate(['/products']);
      } else if (response.role === 'Administrator') {
        this.router.navigate(['/admin-dashboard']);
      }
    },
      error: (error) => {
        console.error('Login failed', error);
        this.errorMessage = 'Email ou mot de passe incorrect';
      }
    });
  }
}
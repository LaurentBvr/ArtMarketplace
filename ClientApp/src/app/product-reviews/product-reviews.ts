import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-product-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-reviews.html',
  styleUrl: './product-reviews.css'
})
export class ProductReviewsComponent implements OnInit {
  productId: number = 0;
  product: any = null;
  reviews: any[] = [];
  newReview = {
    rating: 5,
    comment: ''
  };
  canReview = false;
  hasReviewed = false;
  errorMessage = '';
  successMessage = '';
  userRole = '';

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.productId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadProduct();
    this.loadReviews();
    this.checkCanReview();
    
    // Récupérer le rôle de l'utilisateur
    const token = this.authService.getToken();
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      this.userRole = payload.role;
    }
  }

  loadProduct() {
    this.http.get(`http://localhost:5076/api/Products/${this.productId}`)
      .subscribe({
        next: (data) => {
          this.product = data;
        },
        error: (error) => {
          console.error('Error loading product:', error);
        }
      });
  }

  loadReviews() {
  this.http.get<any[]>(`http://localhost:5076/api/Reviews/product/${this.productId}`)
    .subscribe({
      next: (data) => {
        this.reviews = data;
        const userId = this.getUserId();
        this.hasReviewed = data.some(review => review.customerId === userId);
      },
      error: (error) => {
        console.error('Error loading reviews:', error); // Gardez seulement les erreurs
      }
    });
}

  checkCanReview() {
  const token = this.authService.getToken();
  if (!token) return;

  const headers = new HttpHeaders({
    'Authorization': `Bearer ${token}`
  });

  this.http.get<any[]>('http://localhost:5076/api/Orders', { headers })
    .subscribe({
      next: (orders) => {
        const hasDeliveredOrder = orders.some(order => order.status === 'Delivered');
        this.canReview = hasDeliveredOrder && !this.hasReviewed;
      },
      error: (error) => {
        console.error('Error checking orders:', error); // Gardez seulement les erreurs
        this.canReview = false;
      }
    });
}

  submitReview() {
    const token = this.authService.getToken();
    if (!token) {
      this.router.navigate(['/login']);
      return;
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    const reviewData = {
      productId: this.productId,
      rating: this.newReview.rating,
      comment: this.newReview.comment
    };

    this.http.post('http://localhost:5076/api/Reviews', reviewData, { headers })
      .subscribe({
        next: (response) => {
          this.successMessage = 'Avis ajouté avec succès !';
          this.newReview = { rating: 5, comment: '' };
          this.loadReviews();
          this.hasReviewed = true;
          this.canReview = false;
        },
        error: (error) => {
          console.error('Error submitting review:', error);
          if (error.error && typeof error.error === 'string') {
            this.errorMessage = error.error;
          } else {
            this.errorMessage = 'Erreur lors de l\'envoi de l\'avis';
          }
        }
      });
  }

  respondToReview(reviewId: number, response: string) {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.put(`http://localhost:5076/api/Reviews/${reviewId}/respond`, 
      { response }, 
      { headers }
    ).subscribe({
      next: () => {
        this.loadReviews();
        alert('Réponse ajoutée !');
      },
      error: (error) => {
        console.error('Error responding to review:', error);
      }
    });
  }

  getUserId(): number {
    const token = this.authService.getToken();
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return parseInt(payload.nameid);
    }
    return 0;
  }
}
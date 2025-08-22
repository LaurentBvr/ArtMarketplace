import { Routes } from '@angular/router';
import { LoginComponent } from './login/login';
import { ProductsComponent } from './products/products';
import { HomeComponent } from './home/home';
import { ProductCreateComponent } from './product-create/product-create';
import { CartComponent } from './cart/cart';
import { CheckoutComponent } from './checkout/checkout';
import { RegisterComponent } from './register/register';
import { MyOrdersComponent } from './my-orders/my-orders';
import { ProductReviewsComponent } from './product-reviews/product-reviews';
import { ProductSearchComponent } from './product-search/product-search';
import { ArtisanDashboardComponent } from './artisan-dashboard/artisan-dashboard';
import { CustomerDashboardComponent } from './customer-dashboard/customer-dashboard';
import { AdminDashboardComponent } from './admin-dashboard/admin-dashboard';
import { DeliveryDashboardComponent } from './delivery-dashboard/delivery-dashboard';
import { CustomerProfileComponent } from './customer-profile/customer-profile';
import { ArtisanProfileComponent } from './artisan-profile/artisan-profile';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'products', component: ProductsComponent },
  { path: 'product-create', component: ProductCreateComponent },
  { path: 'cart', component: CartComponent },
  { path: 'checkout', component: CheckoutComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'my-orders', component: MyOrdersComponent },
  { path: 'product-reviews/:id', component: ProductReviewsComponent },
  { path: 'search', component: ProductSearchComponent },
  { path: 'artisan-dashboard', component: ArtisanDashboardComponent },
  { path: 'customer-dashboard', component: CustomerDashboardComponent },
  { path: 'admin-dashboard', component: AdminDashboardComponent },
  { path: 'delivery-dashboard', component: DeliveryDashboardComponent },
  { path: 'customer-profile', component: CustomerProfileComponent },
  { path: 'artisan-profile', component: ArtisanProfileComponent },
  { path: '**', redirectTo: '' } // Redirection pour les routes non trouvées
];
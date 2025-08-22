# ArtMarketplace

ArtMarketplace est une **plateforme de marché en ligne** où les artisans peuvent présenter et vendre leurs produits faits main. Les clients peuvent naviguer et acheter, et les livreurs gérer les livraisons.


## Technologie
- **Frontend :** Angular (+ Bootstrap / Angular Material)
- **Backend :** ASP.NET Core RESTful API
- **Base de données :** Entity Framework Core + SQLite
- **Authentification :** JWT
- **Architecture :** N-tier, RESTful

## Cas d'utilisation

### Utilisateurs
- **Artisan :**
  - Créer et gérer des produits
  - Suivre les commandes
  - Répondre aux avis des clients
  - Voir ses revenus
- **Client :**
  - Parcourir et filtrer les produits
  - Passer des commandes
  - Laisser des avis
- **Livreur :**
  - Coordonner les collectes
  - Mettre à jour le statut de livraison
- **Administrateur :**
  - Gérer les utilisateurs
  - Modérer le contenu

## Endpoints API
- `POST /api/auth/register` : Inscription utilisateur
- `GET/POST /api/artisans/:id/products` : Gestion des produits
- `GET /api/customers/:id/orders` : Suivi des commandes clients
- `GET /api/delivery-partners/:id/orders` : Suivi des livraisons
- `GET /api/admin/users` : Gestion des utilisateurs

## Application Frontend
- Authentification et JWT
- Dashboards personnalisés selon le rôle
- Catalogue produits avec recherche et filtres
- Panier et checkout
- Gestion des commandes et profils
- Avis sur les produits
- Interface admin complète

## Structure du projet
- `ArtMarketplace.API/` : Backend .NET
- `ClientApp/` : Frontend Angular
- `.gitignore` : fichiers ignorés par Git

   ```bash
   git clone https://github.com/LaurentBvr/ArtMarketplace.git

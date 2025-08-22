using Microsoft.EntityFrameworkCore;
using ArtMarketplace.API.Models;

namespace ArtMarketplace.API.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        // Tables
        public DbSet<User> Users { get; set; }
        public DbSet<Product> Products { get; set; }
        public DbSet<Order> Orders { get; set; }
        public DbSet<OrderItem> OrderItems { get; set; }
        public DbSet<Review> Reviews { get; set; }
        public DbSet<Favorite> Favorites { get; set; } 

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configuration User
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Email).IsRequired().HasMaxLength(100);
                entity.HasIndex(e => e.Email).IsUnique();
                entity.Property(e => e.Password).IsRequired();
                entity.Property(e => e.FirstName).HasMaxLength(50);
                entity.Property(e => e.LastName).HasMaxLength(50);
                entity.Property(e => e.Role).HasConversion<int>();
            });

            // Configuration Product
            modelBuilder.Entity<Product>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Name).IsRequired().HasMaxLength(200);
                entity.Property(e => e.Price).HasPrecision(18, 2);
                entity.Property(e => e.Category).HasMaxLength(50);

                // Relation avec Artisan
                entity.HasOne(p => p.Artisan)
                    .WithMany(u => u.Products)
                    .HasForeignKey(p => p.ArtisanId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // Configuration Order
            modelBuilder.Entity<Order>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.OrderNumber).IsRequired().HasMaxLength(50);
                entity.HasIndex(e => e.OrderNumber).IsUnique();
                entity.Property(e => e.TotalAmount).HasPrecision(18, 2);
                entity.Property(e => e.Status).HasConversion<int>();

                // Relation avec Customer
                entity.HasOne(o => o.Customer)
                    .WithMany(u => u.Orders)
                    .HasForeignKey(o => o.CustomerId)
                    .OnDelete(DeleteBehavior.Restrict);

                // Relation avec DeliveryPartner
                entity.HasOne(o => o.DeliveryPartner)
                    .WithMany(u => u.DeliveryOrders)
                    .HasForeignKey(o => o.DeliveryPartnerId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // Configuration OrderItem
            modelBuilder.Entity<OrderItem>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.UnitPrice).HasPrecision(18, 2);
                entity.Property(e => e.TotalPrice).HasPrecision(18, 2);

                // Relations
                entity.HasOne(oi => oi.Order)
                    .WithMany(o => o.OrderItems)
                    .HasForeignKey(oi => oi.OrderId);

                entity.HasOne(oi => oi.Product)
                    .WithMany(p => p.OrderItems)
                    .HasForeignKey(oi => oi.ProductId);
            });

            // Configuration Review
            modelBuilder.Entity<Review>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Rating).IsRequired();
                entity.Property(e => e.Comment).HasMaxLength(1000);

                // Relations
                entity.HasOne(r => r.Product)
                    .WithMany(p => p.Reviews)
                    .HasForeignKey(r => r.ProductId);

                entity.HasOne(r => r.Customer)
                    .WithMany(u => u.Reviews)
                    .HasForeignKey(r => r.CustomerId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // Configuration Favorite ← NOUVELLE CONFIGURATION
            modelBuilder.Entity<Favorite>(entity =>
            {
                entity.HasKey(e => e.Id);

                // Index unique : un user ne peut avoir qu'un favori par produit
                entity.HasIndex(f => new { f.UserId, f.ProductId }).IsUnique();

                // Relations
                entity.HasOne(f => f.User)
                    .WithMany() // Pas de navigation inverse dans User
                    .HasForeignKey(f => f.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(f => f.Product)
                    .WithMany() // Pas de navigation inverse dans Product
                    .HasForeignKey(f => f.ProductId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // Seed data (données de test)
            SeedData(modelBuilder);
        }

        private void SeedData(ModelBuilder modelBuilder)
        {
            // Admin par défaut
            modelBuilder.Entity<User>().HasData(
                new User
                {
                    Id = 1,
                    Email = "admin@artmarketplace.com",
                    Password = "Admin123!", 
                    FirstName = "Admin",
                    LastName = "System",
                    PhoneNumber = "0000000000",
                    Role = UserRole.Administrator,
                    CreatedAt = DateTime.UtcNow
                }
            );

            // Artisan de test
            modelBuilder.Entity<User>().HasData(
                new User
                {
                    Id = 2,
                    Email = "artisan@test.com",
                    Password = "Artisan123!",
                    FirstName = "Jean",
                    LastName = "Artiste",
                    PhoneNumber = "0123456789",
                    Role = UserRole.Artisan,
                    CreatedAt = DateTime.UtcNow
                }
            );

            // Client de test
            modelBuilder.Entity<User>().HasData(
                new User
                {
                    Id = 3,
                    Email = "client@test.com",
                    Password = "Client123!",
                    FirstName = "Marie",
                    LastName = "Cliente",
                    PhoneNumber = "0987654321",
                    Role = UserRole.Customer,
                    CreatedAt = DateTime.UtcNow
                }
            );
        }
    }
}
namespace ArtMarketplace.API.Models
{
    public class User
    {
        public int Id { get; set; }
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty; 
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;

        // Informations d'adresse pour le profil
        public string Address { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string PostalCode { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;

        public UserRole Role { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public bool IsActive { get; set; } = true;

        // Navigation properties
        public List<Product> Products { get; set; } = new(); // Pour les artisans
        public List<Order> Orders { get; set; } = new(); // Pour les clients
        public List<Order> DeliveryOrders { get; set; } = new(); // Pour les livreurs
        public List<Review> Reviews { get; set; } = new(); // Pour les clients
    }

    public enum UserRole
    {
        Customer = 0,
        Artisan = 1,
        DeliveryPartner = 2,
        Administrator = 3
    }
}
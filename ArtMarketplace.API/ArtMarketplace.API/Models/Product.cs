namespace ArtMarketplace.API.Models
{
    public class Product
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string Category { get; set; } = string.Empty; 
        public string ImageUrl { get; set; } = string.Empty;
        public int StockQuantity { get; set; }
        public bool IsAvailable { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;


        // Foreign keys
        public int ArtisanId { get; set; }

        // Navigation properties
        public User Artisan { get; set; } = null!;
        public List<OrderItem> OrderItems { get; set; } = new();
        public List<Review> Reviews { get; set; } = new();
    }
}

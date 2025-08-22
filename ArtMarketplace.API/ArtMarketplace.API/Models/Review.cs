namespace ArtMarketplace.API.Models
{
    public class Review
    {
        public int Id { get; set; }
        public int Rating { get; set; } // 1-5
        public string Comment { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public string? ArtisanResponse { get; set; }
        public DateTime? ResponseDate { get; set; }

        // Foreign keys
        public int ProductId { get; set; }
        public int CustomerId { get; set; }

        // Navigation properties
        public Product Product { get; set; } = null!;
        public User Customer { get; set; } = null!;
    }
}

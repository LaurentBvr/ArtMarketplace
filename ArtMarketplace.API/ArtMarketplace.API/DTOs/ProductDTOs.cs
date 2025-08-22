namespace ArtMarketplace.API.DTOs
{
    public class CreateProductDto
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string Category { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public int StockQuantity { get; set; }
    }

    public class UpdateProductDto
    {
        public string? Name { get; set; }
        public string? Description { get; set; }
        public decimal? Price { get; set; }
        public string? Category { get; set; }
        public string? ImageUrl { get; set; }
        public int? StockQuantity { get; set; }
        public bool? IsAvailable { get; set; }
    }

    public class ProductDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string Category { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public int StockQuantity { get; set; }
        public bool IsAvailable { get; set; }
        public DateTime CreatedAt { get; set; }
        // Infos sur l'artisan
        public int ArtisanId { get; set; }
        public string ArtisanName { get; set; } = string.Empty;
        // Stats
        public double AverageRating { get; set; }
        public int TotalReviews { get; set; }
    }

    public class ProductListDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string Category { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public bool IsAvailable { get; set; }
        public string ArtisanName { get; set; } = string.Empty;
        public double AverageRating { get; set; }
        public int StockQuantity { get; set; }
        // Propriétés ajoutées pour l'Admin Panel
        public int ArtisanId { get; set; }
        public int TotalReviews { get; set; }
        public DateTime CreatedAt { get; set; }

    }
}
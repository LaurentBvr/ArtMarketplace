namespace ArtMarketplace.API.DTOs
{
    public class FavoriteDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public decimal ProductPrice { get; set; }
        public string ProductImage { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string ArtisanName { get; set; } = string.Empty;
        public int ArtisanId { get; set; }
        public DateTime CreatedAt { get; set; }
        public double AverageRating { get; set; }
        public bool IsAvailable { get; set; }
    }

    public class AddFavoriteDto
    {
        public int ProductId { get; set; }
    }

    public class FavoriteResponseDto
    {
        public string Message { get; set; } = string.Empty;
        public bool Success { get; set; }
    }
}
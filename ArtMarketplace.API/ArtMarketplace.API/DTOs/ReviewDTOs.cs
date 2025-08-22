namespace ArtMarketplace.API.DTOs
{
    public class CreateReviewDto
    {
        public int ProductId { get; set; }
        public int Rating { get; set; } // 1-5
        public string Comment { get; set; } = string.Empty;
    }

    public class ReviewDto
    {
        public int Id { get; set; }
        public int Rating { get; set; }
        public string Comment { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public string? ArtisanResponse { get; set; }
        public DateTime? ResponseDate { get; set; }

        // Product info
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;

        // Customer info
        public int CustomerId { get; set; }
        public string CustomerName { get; set; } = string.Empty;
    }

    public class ArtisanResponseDto
    {
        public string Response { get; set; } = string.Empty;
    }
}
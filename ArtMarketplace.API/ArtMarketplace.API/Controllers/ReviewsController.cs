using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ArtMarketplace.API.Data;
using ArtMarketplace.API.DTOs;
using ArtMarketplace.API.Models;

namespace ArtMarketplace.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ReviewsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ReviewsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Reviews/product/5
        [HttpGet("product/{productId}")]
        public async Task<ActionResult<IEnumerable<ReviewDto>>> GetProductReviews(int productId)
        {
            var reviews = await _context.Reviews
                .Include(r => r.Customer)
                .Include(r => r.Product)
                .Where(r => r.ProductId == productId)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new ReviewDto
                {
                    Id = r.Id,
                    Rating = r.Rating,
                    Comment = r.Comment,
                    CreatedAt = r.CreatedAt,
                    ArtisanResponse = r.ArtisanResponse,
                    ResponseDate = r.ResponseDate,
                    ProductId = r.ProductId,
                    ProductName = r.Product.Name,
                    CustomerId = r.CustomerId,
                    CustomerName = $"{r.Customer.FirstName} {r.Customer.LastName}"
                }).ToListAsync();

            return Ok(reviews);
        }

        // POST: api/Reviews (Customers only)
        [HttpPost]
        [Authorize(Roles = "Customer")]
        public async Task<ActionResult<ReviewDto>> CreateReview(CreateReviewDto createDto)
        {
            var customerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            // Vérifier que le produit existe
            var product = await _context.Products.FindAsync(createDto.ProductId);
            if (product == null)
                return NotFound("Produit introuvable.");

            // Vérifier que le client a acheté ce produit
            var hasPurchased = await _context.Orders
                .Include(o => o.OrderItems)
                .AnyAsync(o => o.CustomerId == customerId &&
                              o.Status == OrderStatus.Delivered &&
                              o.OrderItems.Any(oi => oi.ProductId == createDto.ProductId));

            if (!hasPurchased)
                return BadRequest("Vous devez avoir acheté ce produit pour laisser un avis.");

            // Vérifier qu'il n'a pas déjà laissé un avis
            var existingReview = await _context.Reviews
                .AnyAsync(r => r.CustomerId == customerId && r.ProductId == createDto.ProductId);

            if (existingReview)
                return BadRequest("Vous avez déjà laissé un avis pour ce produit.");

            // Valider le rating
            if (createDto.Rating < 1 || createDto.Rating > 5)
                return BadRequest("La note doit être entre 1 et 5.");

            var review = new Review
            {
                ProductId = createDto.ProductId,
                CustomerId = customerId,
                Rating = createDto.Rating,
                Comment = createDto.Comment,
                CreatedAt = DateTime.UtcNow
            };

            _context.Reviews.Add(review);
            await _context.SaveChangesAsync();

            // Retourner le DTO
            var customer = await _context.Users.FindAsync(customerId);
            return CreatedAtAction(null, new ReviewDto
            {
                Id = review.Id,
                Rating = review.Rating,
                Comment = review.Comment,
                CreatedAt = review.CreatedAt,
                ProductId = review.ProductId,
                ProductName = product.Name,
                CustomerId = customerId,
                CustomerName = $"{customer!.FirstName} {customer.LastName}"
            });
        }

        // PUT: api/Reviews/5/respond (Artisans only)
        [HttpPut("{id}/respond")]
        [Authorize(Roles = "Artisan")]
        public async Task<IActionResult> RespondToReview(int id, ArtisanResponseDto responseDto)
        {
            var artisanId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var review = await _context.Reviews
                .Include(r => r.Product)
                .FirstOrDefaultAsync(r => r.Id == id);

            if (review == null)
                return NotFound();

            // Vérifier que l'artisan est bien le propriétaire du produit
            if (review.Product.ArtisanId != artisanId)
                return Forbid("Vous ne pouvez répondre qu'aux avis sur vos produits.");

            review.ArtisanResponse = responseDto.Response;
            review.ResponseDate = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return NoContent();
        }

        // GET: api/Reviews/my-products (Artisans only)
        [HttpGet("my-products")]
        [Authorize(Roles = "Artisan")]
        public async Task<ActionResult<IEnumerable<ReviewDto>>> GetMyProductsReviews()
        {
            var artisanId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var reviews = await _context.Reviews
                .Include(r => r.Customer)
                .Include(r => r.Product)
                .Where(r => r.Product.ArtisanId == artisanId)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new ReviewDto
                {
                    Id = r.Id,
                    Rating = r.Rating,
                    Comment = r.Comment,
                    CreatedAt = r.CreatedAt,
                    ArtisanResponse = r.ArtisanResponse,
                    ResponseDate = r.ResponseDate,
                    ProductId = r.ProductId,
                    ProductName = r.Product.Name,
                    CustomerId = r.CustomerId,
                    CustomerName = $"{r.Customer.FirstName} {r.Customer.LastName}"
                }).ToListAsync();

            return Ok(reviews);
        }
    }
}
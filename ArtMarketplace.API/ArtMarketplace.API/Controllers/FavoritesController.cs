using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ArtMarketplace.API.Data;
using ArtMarketplace.API.Models;
using ArtMarketplace.API.DTOs;

namespace ArtMarketplace.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class FavoritesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public FavoritesController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Favorites
        [HttpGet]
        public async Task<ActionResult<IEnumerable<FavoriteDto>>> GetFavorites()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var favorites = await _context.Favorites
                .Where(f => f.UserId == userId)
                .Include(f => f.Product)
                    .ThenInclude(p => p.Artisan)
                .Include(f => f.Product)
                    .ThenInclude(p => p.Reviews)
                .Select(f => new FavoriteDto
                {
                    Id = f.Id,
                    ProductId = f.ProductId,
                    ProductName = f.Product.Name,
                    ProductPrice = f.Product.Price,
                    ProductImage = f.Product.ImageUrl,
                    Category = f.Product.Category,
                    ArtisanName = $"{f.Product.Artisan.FirstName} {f.Product.Artisan.LastName}",
                    ArtisanId = f.Product.ArtisanId,
                    CreatedAt = f.CreatedAt,
                    AverageRating = f.Product.Reviews.Any() ? f.Product.Reviews.Average(r => r.Rating) : 0,
                    IsAvailable = f.Product.IsAvailable
                })
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();

            return Ok(favorites);
        }

        // GET: api/Favorites/check/{productId}
        [HttpGet("check/{productId}")]
        public async Task<ActionResult<bool>> IsFavorite(int productId)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var exists = await _context.Favorites
                .AnyAsync(f => f.UserId == userId && f.ProductId == productId);

            return Ok(exists);
        }

        // POST: api/Favorites/{productId}
        [HttpPost("{productId}")]
        public async Task<ActionResult<FavoriteResponseDto>> AddFavorite(int productId)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            // Vérifier si le produit existe
            var productExists = await _context.Products.AnyAsync(p => p.Id == productId);
            if (!productExists)
                return NotFound(new FavoriteResponseDto
                {
                    Message = "Produit non trouvé",
                    Success = false
                });

            // Vérifier si déjà en favori
            var existingFavorite = await _context.Favorites
                .FirstOrDefaultAsync(f => f.UserId == userId && f.ProductId == productId);

            if (existingFavorite != null)
                return BadRequest(new FavoriteResponseDto
                {
                    Message = "Produit déjà en favori",
                    Success = false
                });

            var favorite = new Favorite
            {
                UserId = userId,
                ProductId = productId,
                CreatedAt = DateTime.UtcNow
            };

            _context.Favorites.Add(favorite);
            await _context.SaveChangesAsync();

            return Ok(new FavoriteResponseDto
            {
                Message = "Produit ajouté aux favoris",
                Success = true
            });
        }

        // DELETE: api/Favorites/{productId}
        [HttpDelete("{productId}")]
        public async Task<ActionResult<FavoriteResponseDto>> RemoveFavorite(int productId)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var favorite = await _context.Favorites
                .FirstOrDefaultAsync(f => f.UserId == userId && f.ProductId == productId);

            if (favorite == null)
                return NotFound(new FavoriteResponseDto
                {
                    Message = "Favori non trouvé",
                    Success = false
                });

            _context.Favorites.Remove(favorite);
            await _context.SaveChangesAsync();

            return Ok(new FavoriteResponseDto
            {
                Message = "Produit retiré des favoris",
                Success = true
            });
        }

        // DELETE: api/Favorites/clear
        [HttpDelete("clear")]
        public async Task<ActionResult<FavoriteResponseDto>> ClearFavorites()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var favorites = await _context.Favorites
                .Where(f => f.UserId == userId)
                .ToListAsync();

            if (!favorites.Any())
                return Ok(new FavoriteResponseDto
                {
                    Message = "Aucun favori à supprimer",
                    Success = true
                });

            _context.Favorites.RemoveRange(favorites);
            await _context.SaveChangesAsync();

            return Ok(new FavoriteResponseDto
            {
                Message = $"{favorites.Count} favoris supprimés",
                Success = true
            });
        }

        // GET: api/Favorites/count
        [HttpGet("count")]
        public async Task<ActionResult<int>> GetFavoritesCount()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var count = await _context.Favorites
                .CountAsync(f => f.UserId == userId);

            return Ok(count);
        }
    }
}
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
    public class ProductsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ProductsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Products
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ProductListDto>>> GetProducts(
            [FromQuery] string? category = null,
            [FromQuery] decimal? minPrice = null,
            [FromQuery] decimal? maxPrice = null,
            [FromQuery] string? search = null,
            [FromQuery] bool includeUnavailable = false)
        {
            var query = _context.Products
                .Include(p => p.Artisan)
                .Include(p => p.Reviews)
                .AsQueryable();

            // Pour les admins, inclure les produits non disponibles si demandé
            if (!includeUnavailable)
            {
                query = query.Where(p => p.IsAvailable);
            }

            // Filtres
            if (!string.IsNullOrEmpty(category))
                query = query.Where(p => p.Category.ToLower() == category.ToLower());

            if (minPrice.HasValue)
                query = query.Where(p => p.Price >= minPrice.Value);

            if (maxPrice.HasValue)
                query = query.Where(p => p.Price <= maxPrice.Value);

            if (!string.IsNullOrEmpty(search))
                query = query.Where(p => p.Name.Contains(search) || p.Description.Contains(search));

            var products = await query.Select(p => new ProductListDto
            {
                Id = p.Id,
                Name = p.Name,
                Price = p.Price,
                Category = p.Category,
                ImageUrl = p.ImageUrl,
                IsAvailable = p.IsAvailable,
                ArtisanId = p.ArtisanId,
                ArtisanName = $"{p.Artisan.FirstName} {p.Artisan.LastName}",
                AverageRating = p.Reviews.Any() ? p.Reviews.Average(r => r.Rating) : 0,
                TotalReviews = p.Reviews.Count,
                CreatedAt = p.CreatedAt,
                StockQuantity = p.StockQuantity
            }).ToListAsync();

            return Ok(products);
        }

        // GET: api/Products/5
        [HttpGet("{id}")]
        public async Task<ActionResult<ProductDto>> GetProduct(int id)
        {
            var product = await _context.Products
                .Include(p => p.Artisan)
                .Include(p => p.Reviews)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (product == null)
                return NotFound();

            var productDto = new ProductDto
            {
                Id = product.Id,
                Name = product.Name,
                Description = product.Description,
                Price = product.Price,
                Category = product.Category,
                ImageUrl = product.ImageUrl,
                StockQuantity = product.StockQuantity,
                IsAvailable = product.IsAvailable,
                CreatedAt = product.CreatedAt,
                ArtisanId = product.ArtisanId,
                ArtisanName = $"{product.Artisan.FirstName} {product.Artisan.LastName}",
                AverageRating = product.Reviews.Any() ? product.Reviews.Average(r => r.Rating) : 0,
                TotalReviews = product.Reviews.Count
            };

            return Ok(productDto);
        }

        // POST: api/Products (Artisans only)
        [HttpPost]
        [Authorize(Roles = "Artisan")]
        public async Task<ActionResult<ProductDto>> CreateProduct(CreateProductDto createDto)
        {
            // Récupérer l'ID de l'artisan connecté
            var artisanId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var product = new Product
            {
                Name = createDto.Name,
                Description = createDto.Description,
                Price = createDto.Price,
                Category = createDto.Category,
                ImageUrl = createDto.ImageUrl,
                StockQuantity = createDto.StockQuantity,
                IsAvailable = true,
                ArtisanId = artisanId,
                CreatedAt = DateTime.UtcNow
            };

            _context.Products.Add(product);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, new ProductDto
            {
                Id = product.Id,
                Name = product.Name,
                Description = product.Description,
                Price = product.Price,
                Category = product.Category,
                ImageUrl = product.ImageUrl,
                StockQuantity = product.StockQuantity,
                IsAvailable = product.IsAvailable,
                CreatedAt = product.CreatedAt,
                ArtisanId = product.ArtisanId
            });
        }

        // PUT: api/Products/5 (Artisans pour leurs produits + Admins pour tous)
        [HttpPut("{id}")]
        [Authorize(Roles = "Artisan,Administrator")]
        public async Task<IActionResult> UpdateProduct(int id, UpdateProductDto updateDto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

            var product = await _context.Products.FindAsync(id);

            if (product == null)
                return NotFound();

            // Vérifier les permissions :
            // - Les artisans ne peuvent modifier que leurs propres produits
            // - Les administrateurs peuvent modifier tous les produits
            if (userRole == "Artisan" && product.ArtisanId != userId)
                return Forbid("Vous ne pouvez modifier que vos propres produits.");

            // Mettre à jour seulement les champs fournis
            if (!string.IsNullOrEmpty(updateDto.Name))
                product.Name = updateDto.Name;

            if (!string.IsNullOrEmpty(updateDto.Description))
                product.Description = updateDto.Description;

            if (updateDto.Price.HasValue)
                product.Price = updateDto.Price.Value;

            if (!string.IsNullOrEmpty(updateDto.Category))
                product.Category = updateDto.Category;

            if (!string.IsNullOrEmpty(updateDto.ImageUrl))
                product.ImageUrl = updateDto.ImageUrl;

            if (updateDto.StockQuantity.HasValue)
                product.StockQuantity = updateDto.StockQuantity.Value;

            if (updateDto.IsAvailable.HasValue)
                product.IsAvailable = updateDto.IsAvailable.Value;

            try
            {
                await _context.SaveChangesAsync();
                return NoContent();
            }
            catch (Exception ex)
            {
                return BadRequest($"Erreur lors de la mise à jour: {ex.Message}");
            }
        }

        // DELETE: api/Products/5 (Artisans pour leurs produits + Admins pour tous)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Artisan,Administrator")]
        public async Task<IActionResult> DeleteProduct(int id)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

            var product = await _context.Products.FindAsync(id);

            if (product == null)
                return NotFound();

            // Vérifier les permissions :
            // - Les artisans ne peuvent supprimer que leurs propres produits
            // - Les administrateurs peuvent supprimer tous les produits
            if (userRole == "Artisan" && product.ArtisanId != userId)
                return Forbid("Vous ne pouvez supprimer que vos propres produits.");

            try
            {
                // Option 1: Soft delete (recommandé pour préserver l'historique)
                product.IsAvailable = false;
                await _context.SaveChangesAsync();

                // Option 2: Hard delete (décommentez si vous voulez une suppression définitive)
                // _context.Products.Remove(product);
                // await _context.SaveChangesAsync();

                return NoContent();
            }
            catch (Exception ex)
            {
                return BadRequest($"Erreur lors de la suppression: {ex.Message}");
            }
        }

        // GET: api/Products/artisan/{artisanId}
        [HttpGet("artisan/{artisanId}")]
        public async Task<ActionResult<IEnumerable<ProductListDto>>> GetArtisanProducts(int artisanId)
        {
            var products = await _context.Products
                .Include(p => p.Artisan)
                .Include(p => p.Reviews)
                .Where(p => p.ArtisanId == artisanId)
                .Select(p => new ProductListDto
                {
                    Id = p.Id,
                    Name = p.Name,
                    Price = p.Price,
                    Category = p.Category,
                    ImageUrl = p.ImageUrl,
                    IsAvailable = p.IsAvailable,
                    ArtisanId = p.ArtisanId,
                    ArtisanName = $"{p.Artisan.FirstName} {p.Artisan.LastName}",
                    AverageRating = p.Reviews.Any() ? p.Reviews.Average(r => r.Rating) : 0,
                    TotalReviews = p.Reviews.Count,
                    CreatedAt = p.CreatedAt,
                    StockQuantity = p.StockQuantity
                }).ToListAsync();

            return Ok(products);
        }

        // GET: api/Products/admin/all (Admin seulement - tous les produits incluant non disponibles)
        [HttpGet("admin/all")]
        [Authorize(Roles = "Administrator")]
        public async Task<ActionResult<IEnumerable<ProductListDto>>> GetAllProductsForAdmin()
        {
            var products = await _context.Products
                .Include(p => p.Artisan)
                .Include(p => p.Reviews)
                .Select(p => new ProductListDto
                {
                    Id = p.Id,
                    Name = p.Name,
                    Price = p.Price,
                    Category = p.Category,
                    ImageUrl = p.ImageUrl,
                    IsAvailable = p.IsAvailable,
                    ArtisanId = p.ArtisanId,
                    ArtisanName = $"{p.Artisan.FirstName} {p.Artisan.LastName}",
                    AverageRating = p.Reviews.Any() ? p.Reviews.Average(r => r.Rating) : 0,
                    TotalReviews = p.Reviews.Count,
                    CreatedAt = p.CreatedAt,
                    StockQuantity = p.StockQuantity
                }).ToListAsync();

            return Ok(products);
        }

        // PUT: api/Products/{id}/approve (Admin seulement - approuver un produit)
        [HttpPut("{id}/approve")]
        [Authorize(Roles = "Administrator")]
        public async Task<IActionResult> ApproveProduct(int id)
        {
            var product = await _context.Products.FindAsync(id);

            if (product == null)
                return NotFound();

            product.IsAvailable = true;

            try
            {
                await _context.SaveChangesAsync();
                return Ok(new { message = "Produit approuvé avec succès" });
            }
            catch (Exception ex)
            {
                return BadRequest($"Erreur lors de l'approbation: {ex.Message}");
            }
        }

        // PUT: api/Products/{id}/reject (Admin seulement - rejeter un produit)
        [HttpPut("{id}/reject")]
        [Authorize(Roles = "Administrator")]
        public async Task<IActionResult> RejectProduct(int id)
        {
            var product = await _context.Products.FindAsync(id);

            if (product == null)
                return NotFound();

            product.IsAvailable = false;

            try
            {
                await _context.SaveChangesAsync();
                return Ok(new { message = "Produit rejeté avec succès" });
            }
            catch (Exception ex)
            {
                return BadRequest($"Erreur lors du rejet: {ex.Message}");
            }
        }
    }
}
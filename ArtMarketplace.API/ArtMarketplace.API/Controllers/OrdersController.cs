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
    [Authorize]
    public class OrdersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public OrdersController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Orders (filtered by user role)
        [HttpGet]
        public async Task<ActionResult<IEnumerable<OrderListDto>>> GetOrders()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

            IQueryable<Order> query = _context.Orders
                .Include(o => o.Customer)
                .Include(o => o.DeliveryPartner)
                .Include(o => o.OrderItems);

            // Filtrer selon le rôle
            switch (userRole)
            {
                case "Customer":
                    query = query.Where(o => o.CustomerId == userId);
                    break;
                case "DeliveryPartner":
                    // Le livreur voit toutes les commandes livrables + celles qui lui sont assignées + celles livrées
                    query = query.Where(o =>
                        o.Status == OrderStatus.Processing ||
                        o.Status == OrderStatus.Shipped ||
                        o.Status == OrderStatus.InTransit ||
                        o.Status == OrderStatus.Delivered ||  
                        o.DeliveryPartnerId == userId
                    );
                    break;
                case "Administrator":
                    // Admin voit tout
                    break;
                case "Artisan":
                    // Artisan voit les commandes contenant ses produits
                    query = query.Where(o => o.OrderItems.Any(oi => oi.Product.ArtisanId == userId));
                    break;
                default:
                    return Forbid();
            }

            var orders = await query.Select(o => new OrderListDto
            {
                Id = o.Id,
                OrderNumber = o.OrderNumber,
                OrderDate = o.OrderDate,
                Status = o.Status.ToString(),
                TotalAmount = o.TotalAmount,
                ItemCount = o.OrderItems.Count,
                CustomerName = $"{o.Customer.FirstName} {o.Customer.LastName}",
                DeliveryPartnerName = o.DeliveryPartner != null 
                ? $"{o.DeliveryPartner.FirstName} {o.DeliveryPartner.LastName}"
                : "Non assigné"
            }).OrderByDescending(o => o.OrderDate).ToListAsync();

            return Ok(orders);
        }

        // GET: api/Orders/5
        [HttpGet("{id}")]
        public async Task<ActionResult<OrderDto>> GetOrder(int id)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

            var order = await _context.Orders
                .Include(o => o.Customer)
                .Include(o => o.DeliveryPartner)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.Product)
                        .ThenInclude(p => p.Artisan)
                .FirstOrDefaultAsync(o => o.Id == id);

            if (order == null)
                return NotFound();

            bool hasAccess = userRole switch
            {
                "Customer" => order.CustomerId == userId,
                "DeliveryPartner" => true, 
                "Administrator" => true,
                "Artisan" => order.OrderItems.Any(oi => oi.Product.ArtisanId == userId),
                _ => false
            };

            if (!hasAccess)
                return Forbid();

            var orderDto = new OrderDto
            {
                Id = order.Id,
                OrderNumber = order.OrderNumber,
                OrderDate = order.OrderDate,
                Status = order.Status.ToString(),
                TotalAmount = order.TotalAmount,
                ShippingAddress = order.ShippingAddress,
                Notes = order.Notes,
                CustomerId = order.CustomerId,
                CustomerName = $"{order.Customer.FirstName} {order.Customer.LastName}",
                CustomerEmail = order.Customer.Email,
                DeliveryPartnerId = order.DeliveryPartnerId,
                DeliveryPartnerName = order.DeliveryPartner != null ?
                    $"{order.DeliveryPartner.FirstName} {order.DeliveryPartner.LastName}" : null,
                Items = order.OrderItems.Select(oi => new OrderDetailItemDto
                {
                    Id = oi.Id,
                    ProductId = oi.ProductId,
                    ProductName = oi.Product.Name,
                    ProductImage = oi.Product.ImageUrl,
                    Quantity = oi.Quantity,
                    UnitPrice = oi.UnitPrice,
                    TotalPrice = oi.TotalPrice,
                    ArtisanName = $"{oi.Product.Artisan.FirstName} {oi.Product.Artisan.LastName}"
                }).ToList()
            };

            return Ok(orderDto);
        }

        // POST: api/Orders (Customers only)
        [HttpPost]
        [Authorize(Roles = "Customer")]
        public async Task<ActionResult<OrderDto>> CreateOrder(CreateOrderDto createDto)
        {
            var customerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            // Vérifier que tous les produits existent et sont disponibles
            var productIds = createDto.Items.Select(i => i.ProductId).ToList();
            var products = await _context.Products
                .Where(p => productIds.Contains(p.Id) && p.IsAvailable)
                .ToListAsync();

            if (products.Count != createDto.Items.Count)
                return BadRequest("Un ou plusieurs produits ne sont pas disponibles.");

            // Créer la commande
            var order = new Order
            {
                OrderNumber = $"ORD-{DateTime.UtcNow:yyyyMMddHHmmss}-{customerId}",
                OrderDate = DateTime.UtcNow,
                Status = OrderStatus.Pending,
                ShippingAddress = createDto.ShippingAddress,
                Notes = createDto.Notes,
                CustomerId = customerId,
                OrderItems = new List<OrderItem>()
            };

            decimal totalAmount = 0;

            // Ajouter les items
            foreach (var itemDto in createDto.Items)
            {
                var product = products.First(p => p.Id == itemDto.ProductId);

                // Vérifier le stock
                if (product.StockQuantity < itemDto.Quantity)
                    return BadRequest($"Stock insuffisant pour {product.Name}.");

                var orderItem = new OrderItem
                {
                    ProductId = product.Id,
                    Quantity = itemDto.Quantity,
                    UnitPrice = product.Price,
                    TotalPrice = product.Price * itemDto.Quantity
                };

                order.OrderItems.Add(orderItem);
                totalAmount += orderItem.TotalPrice;

                // Réduire le stock
                product.StockQuantity -= itemDto.Quantity;
            }

            order.TotalAmount = totalAmount;

            _context.Orders.Add(order);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetOrder), new { id = order.Id }, new { orderId = order.Id });
        }

        // PUT: api/Orders/5/status (Artisans and DeliveryPartners)
        [HttpPut("{id}/status")]
        [Authorize(Roles = "Artisan,DeliveryPartner,Administrator")]
        public async Task<IActionResult> UpdateOrderStatus(int id, UpdateOrderStatusDto updateDto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

            var order = await _context.Orders
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.Product)
                .FirstOrDefaultAsync(o => o.Id == id);

            if (order == null)
                return NotFound();

            // Vérifier les permissions
            bool canUpdate = userRole switch
            {
                "Administrator" => true,
                "DeliveryPartner" => true, 
                "Artisan" => order.OrderItems.Any(oi => oi.Product.ArtisanId == userId),
                _ => false
            };

            if (!canUpdate)
                return Forbid();

            // Valider le nouveau statut
            if (!Enum.TryParse<OrderStatus>(updateDto.Status, out var newStatus))
                return BadRequest("Statut invalide.");

            order.Status = newStatus;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // PUT: api/Orders/5/assign-delivery (Administrators only)
        [HttpPut("{id}/assign-delivery")]
        [Authorize(Roles = "Administrator")]
        public async Task<IActionResult> AssignDeliveryPartner(int id, AssignDeliveryPartnerDto assignDto)
        {
            var order = await _context.Orders.FindAsync(id);
            if (order == null)
                return NotFound();

            // Vérifier que le delivery partner existe
            var deliveryPartner = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == assignDto.DeliveryPartnerId &&
                                         u.Role == UserRole.DeliveryPartner);

            if (deliveryPartner == null)
                return BadRequest("Livreur invalide.");

            order.DeliveryPartnerId = assignDto.DeliveryPartnerId;
            order.Status = OrderStatus.Shipped;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/Orders/5 (Customers only - if pending)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Customer")]
        public async Task<IActionResult> CancelOrder(int id)
        {
            var customerId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var order = await _context.Orders
                .Include(o => o.OrderItems)
                .FirstOrDefaultAsync(o => o.Id == id && o.CustomerId == customerId);

            if (order == null)
                return NotFound();

            if (order.Status != OrderStatus.Pending)
                return BadRequest("Seules les commandes en attente peuvent être annulées.");

            // Restaurer le stock
            foreach (var item in order.OrderItems)
            {
                var product = await _context.Products.FindAsync(item.ProductId);
                if (product != null)
                    product.StockQuantity += item.Quantity;
            }

            order.Status = OrderStatus.Cancelled;
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}
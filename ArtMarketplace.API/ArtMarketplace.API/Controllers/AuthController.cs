using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ArtMarketplace.API.Data;
using ArtMarketplace.API.DTOs;
using ArtMarketplace.API.Models;
using ArtMarketplace.API.Services;

namespace ArtMarketplace.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly JwtService _jwtService;

        public AuthController(ApplicationDbContext context, JwtService jwtService)
        {
            _context = context;
            _jwtService = jwtService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterDto registerDto)
        {
            // Vérifier si l'email existe déjà
            if (await _context.Users.AnyAsync(u => u.Email == registerDto.Email))
            {
                return BadRequest(new { message = "Cet email est déjà utilisé." });
            }

            // Valider le rôle
            UserRole role;
            switch (registerDto.Role.ToLower())
            {
                case "artisan":
                    role = UserRole.Artisan;
                    break;
                case "deliverypartner":
                    role = UserRole.DeliveryPartner;
                    break;
                case "customer":
                default:
                    role = UserRole.Customer;
                    break;
            }

            // Créer le nouvel utilisateur
            var user = new User
            {
                Email = registerDto.Email,
                Password = registerDto.Password, 
                FirstName = registerDto.FirstName,
                LastName = registerDto.LastName,
                PhoneNumber = registerDto.PhoneNumber,
                Role = role,
                CreatedAt = DateTime.UtcNow
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            // Générer le token
            var token = _jwtService.GenerateToken(user);

            return Ok(new LoginResponseDto
            {
                Token = token,
                Email = user.Email,
                Role = user.Role.ToString(),
                FullName = $"{user.FirstName} {user.LastName}",
                UserId = user.Id
            });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto loginDto)
        {
            // Trouver l'utilisateur
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Email == loginDto.Email);

            if (user == null || user.Password != loginDto.Password)
            {
                return Unauthorized(new { message = "Email ou mot de passe incorrect." });
            }

            if (!user.IsActive)
            {
                return Unauthorized(new { message = "Compte désactivé." });
            }

            // Générer le token
            var token = _jwtService.GenerateToken(user);

            return Ok(new LoginResponseDto
            {
                Token = token,
                Email = user.Email,
                Role = user.Role.ToString(),
                FullName = $"{user.FirstName} {user.LastName}",
                UserId = user.Id
            });
        }
    }
}
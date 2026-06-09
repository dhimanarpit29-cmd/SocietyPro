using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using SocietyPro.API.Data;
using SocietyPro.API.DTOs;
using SocietyPro.API.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace SocietyPro.API.Services;

public interface IAuthService
{
    Task<LoginResponse> LoginAsync(LoginRequest request);
    Task<LoginResponse> RefreshTokenAsync(string refreshToken);
    Task RevokeTokenAsync(string refreshToken);
}

public class AuthService(AppDbContext db, IConfiguration config) : IAuthService
{
    public async Task<LoginResponse> LoginAsync(LoginRequest request)
    {
        var user = await db.Users.Include(u => u.Role).Include(u => u.Phase)
            .FirstOrDefaultAsync(u => u.PhoneNumber == request.PhoneNumber && u.IsActive)
            ?? throw new UnauthorizedAccessException("Invalid credentials.");

        if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid credentials.");

        user.LastLogin = DateTime.UtcNow;
        user.UpdatedAt = DateTime.UtcNow;

        var permissions = await GetPermissionsAsync(user.RoleId);
        var accessToken  = GenerateJwt(user, permissions);
        var refreshToken = await CreateRefreshTokenAsync(user.UserId);

        await db.SaveChangesAsync();

        return new LoginResponse(accessToken, refreshToken,
            ToUserDto(user), permissions);
    }

    public async Task<LoginResponse> RefreshTokenAsync(string refreshToken)
    {
        var stored = await db.RefreshTokens
            .Include(t => t.User).ThenInclude(u => u.Role)
            .Include(t => t.User).ThenInclude(u => u.Phase)
            .FirstOrDefaultAsync(t => t.Token == refreshToken && !t.IsRevoked && t.ExpiresAt > DateTime.UtcNow)
            ?? throw new UnauthorizedAccessException("Invalid or expired refresh token.");

        stored.IsRevoked = true;
        var permissions = await GetPermissionsAsync(stored.User.RoleId);
        var newAccess  = GenerateJwt(stored.User, permissions);
        var newRefresh = await CreateRefreshTokenAsync(stored.UserId);
        await db.SaveChangesAsync();

        return new LoginResponse(newAccess, newRefresh, ToUserDto(stored.User), permissions);
    }

    public async Task RevokeTokenAsync(string refreshToken)
    {
        var stored = await db.RefreshTokens.FirstOrDefaultAsync(t => t.Token == refreshToken);
        if (stored != null) { stored.IsRevoked = true; await db.SaveChangesAsync(); }
    }

    private async Task<List<string>> GetPermissionsAsync(int roleId) =>
        await db.RoleMenuPermissions
            .Where(r => r.RoleId == roleId)
            .Include(r => r.Menu)
            .Select(r => r.Menu.MenuKey)
            .ToListAsync();

    private string GenerateJwt(User user, List<string> permissions)
    {
        var jwt = config.GetSection("JwtSettings");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["SecretKey"]!));
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new(ClaimTypes.Name,           user.FullName),
            new(ClaimTypes.MobilePhone,    user.PhoneNumber),
            new(ClaimTypes.Role,           user.Role.RoleName),
            new("permissions",             string.Join(",", permissions))
        };
        if (user.PhaseId.HasValue)
            claims.Add(new Claim("phaseId", user.PhaseId.Value.ToString()));

        var token = new JwtSecurityToken(
            issuer:   jwt["Issuer"],
            audience: jwt["Audience"],
            claims:   claims,
            expires:  DateTime.UtcNow.AddMinutes(int.Parse(jwt["ExpiryMinutes"]!)),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private async Task<string> CreateRefreshTokenAsync(int userId)
    {
        var days  = int.Parse(config["JwtSettings:RefreshTokenExpiryDays"]!);
        var token = new RefreshToken
        {
            UserId    = userId,
            Token     = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64)),
            ExpiresAt = DateTime.UtcNow.AddDays(days)
        };
        db.RefreshTokens.Add(token);
        return token.Token;
    }

    private static UserDto ToUserDto(User u) =>
        new(u.UserId, u.FullName, u.Email, u.PhoneNumber, u.Role.RoleName, u.RoleId, u.IsActive,
            u.PhaseId, u.Phase?.PhaseName);
}

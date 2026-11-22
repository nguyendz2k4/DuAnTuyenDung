using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using DoAnTotNghiep.Data;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Articles;

[ApiController]
[AllowAnonymous]
[Route("api/articles")]
public class ArticlesController : ControllerBase
{
    private readonly AppDbContext _context;

    public ArticlesController(AppDbContext context)
    {
        _context = context;
    }

    private async Task EnsureSeededAsync()
    {
        if (!await _context.ArticleCategories.AnyAsync() || !await _context.CareerArticles.AnyAsync())
        {
            await DbSeeder.SeedHandbookArticlesAsync(_context);
        }
    }

    public static string ToSlug(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return string.Empty;

        var normalized = input.Trim().ToLowerInvariant()
            .Replace('đ', 'd')
            .Replace('Đ', 'd')
            .Normalize(NormalizationForm.FormD);

        var sb = new StringBuilder();
        foreach (var ch in normalized)
        {
            var uc = CharUnicodeInfo.GetUnicodeCategory(ch);
            if (uc != UnicodeCategory.NonSpacingMark)
            {
                sb.Append(ch);
            }
        }

        var cleaned = sb.ToString().Normalize(NormalizationForm.FormC);
        cleaned = Regex.Replace(cleaned, @"[^a-z0-9\s-]", "");
        cleaned = Regex.Replace(cleaned, @"[\s-]+", "-").Trim('-');
        return cleaned;
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        await EnsureSeededAsync();

        var categories = await _context.ArticleCategories.AsNoTracking()
            .OrderBy(c => c.CategoryId)
            .ToListAsync();

        var publishedCounts = await _context.CareerArticles.AsNoTracking()
            .Where(a => a.Status == null || a.Status == "published")
            .GroupBy(a => a.CategoryId)
            .Select(g => new { CategoryId = g.Key, Count = g.Count() })
            .ToListAsync();

        var data = categories.Select(c =>
        {
            var slug = !string.IsNullOrWhiteSpace(c.Description) && !c.Description.Contains(' ')
                ? c.Description.Trim()
                : ToSlug(c.Name);
            var count = publishedCounts.FirstOrDefault(x => x.CategoryId == c.CategoryId)?.Count ?? 0;
            return new
            {
                categoryId = c.CategoryId,
                name = c.Name,
                slug,
                description = c.Description,
                articleCount = count
            };
        }).ToList();

        return Ok(new { success = true, data });
    }

    [HttpGet]
    public async Task<IActionResult> GetArticles(
        [FromQuery] string? category = null,
        [FromQuery] string? search = null,
        [FromQuery] bool? featured = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12)
    {
        await EnsureSeededAsync();

        var categories = await _context.ArticleCategories.AsNoTracking().ToListAsync();
        var catMap = categories.ToDictionary(
            c => c.CategoryId,
            c => new
            {
                Name = c.Name ?? "Cẩm nang nghề nghiệp",
                Slug = !string.IsNullOrWhiteSpace(c.Description) && !c.Description.Contains(' ')
                    ? c.Description.Trim()
                    : ToSlug(c.Name)
            });

        var query = _context.CareerArticles.AsNoTracking()
            .Where(a => a.Status == null || a.Status == "published");

        if (!string.IsNullOrWhiteSpace(category) && !string.Equals(category, "all", StringComparison.OrdinalIgnoreCase))
        {
            var catTrimmed = category.Trim();
            if (int.TryParse(catTrimmed, out var catId))
            {
                query = query.Where(a => a.CategoryId == catId);
            }
            else
            {
                var matchedCatIds = catMap
                    .Where(kv =>
                        string.Equals(kv.Value.Slug, catTrimmed, StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(kv.Value.Name, catTrimmed, StringComparison.OrdinalIgnoreCase))
                    .Select(kv => (int?)kv.Key)
                    .ToList();

                query = query.Where(a => matchedCatIds.Contains(a.CategoryId));
            }
        }

        if (featured.HasValue)
        {
            query = query.Where(a => a.IsFeatured == featured.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var keyword = search.Trim().ToLower();
            query = query.Where(a =>
                (a.Title != null && a.Title.ToLower().Contains(keyword)) ||
                (a.Summary != null && a.Summary.ToLower().Contains(keyword)) ||
                (a.Content != null && a.Content.ToLower().Contains(keyword)));
        }

        var total = await query.CountAsync();
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var items = await query
            .OrderByDescending(a => a.IsFeatured)
            .ThenByDescending(a => a.CreatedAt)
            .ThenByDescending(a => a.ArticleId)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var data = items.Select(a => MapArticleDto(a, catMap)).ToList();

        return Ok(new
        {
            success = true,
            data,
            total,
            page,
            pageSize
        });
    }

    [HttpGet("{slugOrId}")]
    public async Task<IActionResult> GetArticleDetail(string slugOrId)
    {
        await EnsureSeededAsync();

        var categories = await _context.ArticleCategories.AsNoTracking().ToListAsync();
        var catMap = categories.ToDictionary(
            c => c.CategoryId,
            c => new
            {
                Name = c.Name ?? "Cẩm nang nghề nghiệp",
                Slug = !string.IsNullOrWhiteSpace(c.Description) && !c.Description.Contains(' ')
                    ? c.Description.Trim()
                    : ToSlug(c.Name)
            });

        CareerArticle? article = null;
        if (int.TryParse(slugOrId, out var articleId))
        {
            article = await _context.CareerArticles.FirstOrDefaultAsync(a => a.ArticleId == articleId);
        }

        article ??= await _context.CareerArticles.FirstOrDefaultAsync(a => a.Slug == slugOrId);

        if (article == null)
        {
            return NotFound(new { success = false, message = "Không tìm thấy bài viết." });
        }

        article.ViewCount += 1;
        await _context.SaveChangesAsync();

        var relatedItems = await _context.CareerArticles.AsNoTracking()
            .Where(a => a.ArticleId != article.ArticleId && (a.Status == null || a.Status == "published"))
            .OrderByDescending(a => a.CategoryId == article.CategoryId)
            .ThenByDescending(a => a.IsFeatured)
            .ThenByDescending(a => a.CreatedAt)
            .Take(4)
            .ToListAsync();

        var catInfo = article.CategoryId.HasValue && catMap.TryGetValue(article.CategoryId.Value, out var ci)
            ? ci
            : new { Name = "Thị trường và xu hướng tuyển dụng", Slug = "thi-truong-va-xu-huong-tuyen-dung" };

        var relatedArticles = relatedItems.Select(a => MapArticleDto(a, catMap)).ToList();

        return Ok(new
        {
            success = true,
            data = new
            {
                articleId = article.ArticleId,
                title = article.Title,
                slug = article.Slug,
                summary = article.Summary,
                content = article.Content,
                thumbnailUrl = article.ThumbnailUrl,
                categoryId = article.CategoryId,
                categoryName = catInfo.Name,
                categorySlug = catInfo.Slug,
                authorId = article.AuthorId,
                authorName = string.IsNullOrWhiteSpace(article.AuthorName) ? "TopCV" : article.AuthorName,
                isFeatured = article.IsFeatured,
                status = string.IsNullOrWhiteSpace(article.Status) ? "published" : article.Status,
                viewCount = article.ViewCount,
                createdAt = article.CreatedAt,
                updatedAt = article.UpdatedAt,
                relatedArticles
            }
        });
    }

    private static object MapArticleDto<TCat>(CareerArticle a, Dictionary<int, TCat> catMap) where TCat : class
    {
        dynamic? catInfo = null;
        if (a.CategoryId.HasValue && catMap.TryGetValue(a.CategoryId.Value, out var found))
        {
            catInfo = found;
        }

        string categoryName = catInfo?.Name ?? "Thị trường và xu hướng tuyển dụng";
        string categorySlug = catInfo?.Slug ?? "thi-truong-va-xu-huong-tuyen-dung";

        return new
        {
            articleId = a.ArticleId,
            title = a.Title,
            slug = a.Slug,
            summary = a.Summary,
            content = a.Content,
            thumbnailUrl = a.ThumbnailUrl,
            categoryId = a.CategoryId,
            categoryName,
            categorySlug,
            authorId = a.AuthorId,
            authorName = string.IsNullOrWhiteSpace(a.AuthorName) ? "TopCV" : a.AuthorName,
            isFeatured = a.IsFeatured,
            status = string.IsNullOrWhiteSpace(a.Status) ? "published" : a.Status,
            viewCount = a.ViewCount,
            createdAt = a.CreatedAt,
            updatedAt = a.UpdatedAt
        };
    }
}

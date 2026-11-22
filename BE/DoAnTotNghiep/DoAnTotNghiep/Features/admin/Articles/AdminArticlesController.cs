using DoAnTotNghiep.Data;
using DoAnTotNghiep.Features.users.Articles;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Articles;

public class UpsertArticleDTO
{
    public string? Title { get; set; }
    public string? Slug { get; set; }
    public string? Summary { get; set; }
    public string? Content { get; set; }
    public string? ThumbnailUrl { get; set; }
    public int? CategoryId { get; set; }
    public string? CategorySlug { get; set; }
    public string? AuthorName { get; set; }
    public bool IsFeatured { get; set; }
    public string? Status { get; set; }
}

[ApiController]
[Authorize(Roles = "Admin,Support")]
[Route("api/admin/articles")]
public class AdminArticlesController : ControllerBase
{
    private readonly AppDbContext _context;

    public AdminArticlesController(AppDbContext context)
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

    [HttpGet]
    public async Task<IActionResult> GetAllArticles(
        [FromQuery] string? category = null,
        [FromQuery] string? status = null,
        [FromQuery] string? search = null)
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
                    : ArticlesController.ToSlug(c.Name)
            });

        var query = _context.CareerArticles.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(category) && !string.Equals(category, "all", StringComparison.OrdinalIgnoreCase))
        {
            var catTrimmed = category.Trim();
            if (int.TryParse(catTrimmed, out var catId))
            {
                query = query.Where(a => a.CategoryId == catId);
            }
            else
            {
                var matchedIds = catMap
                    .Where(kv =>
                        string.Equals(kv.Value.Slug, catTrimmed, StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(kv.Value.Name, catTrimmed, StringComparison.OrdinalIgnoreCase))
                    .Select(kv => (int?)kv.Key)
                    .ToList();
                query = query.Where(a => matchedIds.Contains(a.CategoryId));
            }
        }

        if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var statusTrimmed = status.Trim().ToLowerInvariant();
            if (statusTrimmed == "published")
            {
                query = query.Where(a => a.Status == null || a.Status == "published");
            }
            else
            {
                query = query.Where(a => a.Status == statusTrimmed);
            }
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var keyword = search.Trim().ToLower();
            query = query.Where(a =>
                (a.Title != null && a.Title.ToLower().Contains(keyword)) ||
                (a.Summary != null && a.Summary.ToLower().Contains(keyword)) ||
                (a.AuthorName != null && a.AuthorName.ToLower().Contains(keyword)));
        }

        var items = await query
            .OrderByDescending(a => a.IsFeatured)
            .ThenByDescending(a => a.UpdatedAt ?? a.CreatedAt)
            .ThenByDescending(a => a.ArticleId)
            .ToListAsync();

        var data = items.Select(a =>
        {
            var catInfo = a.CategoryId.HasValue && catMap.TryGetValue(a.CategoryId.Value, out var ci)
                ? ci
                : new { Name = "Thị trường và xu hướng tuyển dụng", Slug = "thi-truong-va-xu-huong-tuyen-dung" };

            return new
            {
                articleId = a.ArticleId,
                title = a.Title,
                slug = a.Slug,
                summary = a.Summary,
                content = a.Content,
                thumbnailUrl = a.ThumbnailUrl,
                categoryId = a.CategoryId,
                categoryName = catInfo.Name,
                categorySlug = catInfo.Slug,
                authorId = a.AuthorId,
                authorName = string.IsNullOrWhiteSpace(a.AuthorName) ? "TopCV" : a.AuthorName,
                isFeatured = a.IsFeatured,
                status = string.IsNullOrWhiteSpace(a.Status) ? "published" : a.Status,
                viewCount = a.ViewCount,
                createdAt = a.CreatedAt,
                updatedAt = a.UpdatedAt
            };
        }).ToList();

        return Ok(new { success = true, data });
    }

    [HttpPost]
    public async Task<IActionResult> CreateArticle([FromBody] UpsertArticleDTO model)
    {
        if (string.IsNullOrWhiteSpace(model.Title))
        {
            return BadRequest(new { success = false, message = "Tiêu đề bài viết không được để trống." });
        }

        await EnsureSeededAsync();

        int? categoryId = model.CategoryId;
        if (!categoryId.HasValue && !string.IsNullOrWhiteSpace(model.CategorySlug))
        {
            var cat = await _context.ArticleCategories.AsNoTracking()
                .FirstOrDefaultAsync(c => c.Description == model.CategorySlug || c.Name == model.CategorySlug);
            categoryId = cat?.CategoryId;
        }
        if (!categoryId.HasValue)
        {
            var firstCat = await _context.ArticleCategories.AsNoTracking().OrderBy(c => c.CategoryId).FirstOrDefaultAsync();
            categoryId = firstCat?.CategoryId;
        }

        var baseSlug = !string.IsNullOrWhiteSpace(model.Slug)
            ? ArticlesController.ToSlug(model.Slug)
            : ArticlesController.ToSlug(model.Title);

        if (string.IsNullOrWhiteSpace(baseSlug))
        {
            baseSlug = $"bai-viet-{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}";
        }

        var slug = baseSlug;
        int suffix = 1;
        while (await _context.CareerArticles.AnyAsync(a => a.Slug == slug))
        {
            suffix++;
            slug = $"{baseSlug}-{suffix}";
        }

        int? authorId = int.TryParse(User.FindFirst("UserId")?.Value, out var uid) ? uid : null;
        var now = DateTime.Now;

        var article = new CareerArticle
        {
            Title = model.Title.Trim(),
            Slug = slug,
            Summary = model.Summary?.Trim(),
            Content = model.Content ?? string.Empty,
            ThumbnailUrl = string.IsNullOrWhiteSpace(model.ThumbnailUrl)
                ? "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80"
                : model.ThumbnailUrl.Trim(),
            CategoryId = categoryId,
            AuthorId = authorId,
            AuthorName = string.IsNullOrWhiteSpace(model.AuthorName) ? "TopCV" : model.AuthorName.Trim(),
            IsFeatured = model.IsFeatured,
            Status = string.IsNullOrWhiteSpace(model.Status) ? "published" : model.Status.Trim().ToLowerInvariant(),
            ViewCount = 0,
            CreatedAt = now,
            UpdatedAt = now
        };

        _context.CareerArticles.Add(article);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Tạo bài viết mới thành công!",
            data = article
        });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateArticle(int id, [FromBody] UpsertArticleDTO model)
    {
        var article = await _context.CareerArticles.FirstOrDefaultAsync(a => a.ArticleId == id);
        if (article == null)
        {
            return NotFound(new { success = false, message = "Không tìm thấy bài viết." });
        }

        if (!string.IsNullOrWhiteSpace(model.Title))
        {
            article.Title = model.Title.Trim();
        }

        if (!string.IsNullOrWhiteSpace(model.Slug))
        {
            var newSlug = ArticlesController.ToSlug(model.Slug);
            if (!string.IsNullOrWhiteSpace(newSlug) &&
                !await _context.CareerArticles.AnyAsync(a => a.ArticleId != id && a.Slug == newSlug))
            {
                article.Slug = newSlug;
            }
        }

        if (model.Summary != null)
        {
            article.Summary = model.Summary.Trim();
        }

        if (model.Content != null)
        {
            article.Content = model.Content;
        }

        if (!string.IsNullOrWhiteSpace(model.ThumbnailUrl))
        {
            article.ThumbnailUrl = model.ThumbnailUrl.Trim();
        }

        if (model.CategoryId.HasValue)
        {
            article.CategoryId = model.CategoryId.Value;
        }
        else if (!string.IsNullOrWhiteSpace(model.CategorySlug))
        {
            var cat = await _context.ArticleCategories.AsNoTracking()
                .FirstOrDefaultAsync(c => c.Description == model.CategorySlug || c.Name == model.CategorySlug);
            if (cat != null)
            {
                article.CategoryId = cat.CategoryId;
            }
        }

        if (!string.IsNullOrWhiteSpace(model.AuthorName))
        {
            article.AuthorName = model.AuthorName.Trim();
        }

        article.IsFeatured = model.IsFeatured;

        if (!string.IsNullOrWhiteSpace(model.Status))
        {
            article.Status = model.Status.Trim().ToLowerInvariant();
        }

        article.UpdatedAt = DateTime.Now;
        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Cập nhật bài viết thành công!",
            data = article
        });
    }

    [HttpPut("{id:int}/toggle-featured")]
    public async Task<IActionResult> ToggleFeatured(int id)
    {
        var article = await _context.CareerArticles.FirstOrDefaultAsync(a => a.ArticleId == id);
        if (article == null)
        {
            return NotFound(new { success = false, message = "Không tìm thấy bài viết." });
        }

        article.IsFeatured = !article.IsFeatured;
        article.UpdatedAt = DateTime.Now;
        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = article.IsFeatured ? "Đã đánh dấu bài viết nổi bật." : "Đã bỏ đánh dấu bài viết nổi bật.",
            isFeatured = article.IsFeatured,
            data = article
        });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteArticle(int id)
    {
        var article = await _context.CareerArticles.FirstOrDefaultAsync(a => a.ArticleId == id);
        if (article == null)
        {
            return NotFound(new { success = false, message = "Không tìm thấy bài viết." });
        }

        _context.CareerArticles.Remove(article);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Đã xóa bài viết thành công."
        });
    }
}

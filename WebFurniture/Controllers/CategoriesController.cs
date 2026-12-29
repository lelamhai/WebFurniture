using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Headers;
using System.Text.Json;

namespace WebFurniture.Controllers;

public class CategoriesController : Controller
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<CategoriesController> _logger;

    public CategoriesController(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<CategoriesController> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpGet("/Admin/Categories")]
    public IActionResult Index()
    {
        return View();
    }

    [HttpGet("/Admin/CategoriesData")]
    public async Task<IActionResult> CategoriesData(CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var categoriesApiUrl = _configuration["AdminApi:CategoriesUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Categories";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Get, categoriesApiUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? "[]"
                    : JsonSerializer.Serialize(new { message = "Categories API từ chối yêu cầu." });
            }

            return new ContentResult
            {
                Content = responseContent,
                ContentType = "application/json; charset=utf-8",
                StatusCode = (int)response.StatusCode
            };
        }
        catch (HttpRequestException exception)
        {
            _logger.LogWarning(exception, "Không thể gọi Categories API tại {CategoriesApiUrl}.", categoriesApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Categories API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpGet("/Admin/CategoriesData/Search")]
    public async Task<IActionResult> SearchCategories([FromQuery] string? keyword, CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var categoriesApiUrl = _configuration["AdminApi:CategoriesUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Categories";
        var searchApiUrl = $"{categoriesApiUrl.TrimEnd('/')}/search?keyword={Uri.EscapeDataString(keyword ?? string.Empty)}";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Get, searchApiUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? "[]"
                    : JsonSerializer.Serialize(new { message = "Categories API từ chối yêu cầu." });
            }

            return new ContentResult
            {
                Content = responseContent,
                ContentType = "application/json; charset=utf-8",
                StatusCode = (int)response.StatusCode
            };
        }
        catch (HttpRequestException exception)
        {
            _logger.LogWarning(exception, "Không thể tìm kiếm danh mục với từ khóa {Keyword} tại {CategoriesApiUrl}.", keyword, searchApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Categories API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpGet("/Admin/CategoriesData/{id:int}")]
    public async Task<IActionResult> CategoryData(int id, CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var categoriesApiUrl = _configuration["AdminApi:CategoriesUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Categories";
        var categoryApiUrl = $"{categoriesApiUrl.TrimEnd('/')}/{id}";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Get, categoryApiUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? "{}"
                    : JsonSerializer.Serialize(new { message = "Categories API từ chối yêu cầu." });
            }

            return new ContentResult
            {
                Content = responseContent,
                ContentType = "application/json; charset=utf-8",
                StatusCode = (int)response.StatusCode
            };
        }
        catch (HttpRequestException exception)
        {
            _logger.LogWarning(exception, "Không thể gọi Categories API cho danh mục {CategoryId} tại {CategoriesApiUrl}.", id, categoryApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Categories API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpPost("/Admin/CategoriesData")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(long.MaxValue)]
    [RequestFormLimits(MultipartBodyLengthLimit = long.MaxValue)]
    public async Task<IActionResult> CreateCategory(
        [FromForm(Name = "CategoryName")] string categoryName,
        [FromForm(Name = "ImageUrl")] IFormFile? image,
        CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        if (string.IsNullOrWhiteSpace(categoryName))
        {
            return BadRequest(new { message = "Tên danh mục không được để trống." });
        }

        var categoriesApiUrl = _configuration["AdminApi:CategoriesUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Categories";

        try
        {
            using var content = new MultipartFormDataContent();
            content.Add(new StringContent(categoryName), "CategoryName");

            if (image is { Length: > 0 })
            {
                var fileContent = new StreamContent(image.OpenReadStream());
                if (MediaTypeHeaderValue.TryParse(image.ContentType, out var mediaType))
                {
                    fileContent.Headers.ContentType = mediaType;
                }

                content.Add(fileContent, "ImageUrl", Path.GetFileName(image.FileName));
            }

            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Post, categoriesApiUrl)
            {
                Content = content
            };
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? "{}"
                    : JsonSerializer.Serialize(new { message = "Categories API từ chối yêu cầu." });
            }

            return new ContentResult
            {
                Content = responseContent,
                ContentType = "application/json; charset=utf-8",
                StatusCode = (int)response.StatusCode
            };
        }
        catch (HttpRequestException exception)
        {
            _logger.LogWarning(exception, "Không thể tạo danh mục qua Categories API tại {CategoriesApiUrl}.", categoriesApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Categories API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpPut("/Admin/CategoriesData/{id:int}")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(long.MaxValue)]
    [RequestFormLimits(MultipartBodyLengthLimit = long.MaxValue)]
    public async Task<IActionResult> UpdateCategory(
        int id,
        [FromForm(Name = "CategoryName")] string categoryName,
        [FromForm(Name = "ImageUrl")] IFormFile? image,
        CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        if (string.IsNullOrWhiteSpace(categoryName))
        {
            return BadRequest(new { message = "Tên danh mục không được để trống." });
        }

        var categoriesApiUrl = _configuration["AdminApi:CategoriesUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Categories";
        var categoryApiUrl = $"{categoriesApiUrl.TrimEnd('/')}/{id}";

        try
        {
            using var content = new MultipartFormDataContent();
            content.Add(new StringContent(categoryName), "CategoryName");

            if (image is { Length: > 0 })
            {
                var fileContent = new StreamContent(image.OpenReadStream());
                if (MediaTypeHeaderValue.TryParse(image.ContentType, out var mediaType))
                {
                    fileContent.Headers.ContentType = mediaType;
                }

                content.Add(fileContent, "ImageUrl", Path.GetFileName(image.FileName));
            }

            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Put, categoryApiUrl)
            {
                Content = content
            };
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? "{}"
                    : JsonSerializer.Serialize(new { message = "Categories API từ chối yêu cầu." });
            }

            return new ContentResult
            {
                Content = responseContent,
                ContentType = "application/json; charset=utf-8",
                StatusCode = (int)response.StatusCode
            };
        }
        catch (HttpRequestException exception)
        {
            _logger.LogWarning(exception, "Không thể cập nhật danh mục {CategoryId} qua Categories API tại {CategoriesApiUrl}.", id, categoryApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Categories API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpDelete("/Admin/CategoriesData/{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id, CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var categoriesApiUrl = _configuration["AdminApi:CategoriesUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Categories";
        var categoryApiUrl = $"{categoriesApiUrl.TrimEnd('/')}/{id}";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Delete, categoryApiUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? JsonSerializer.Serialize(new { message = "Xóa danh mục thành công" })
                    : JsonSerializer.Serialize(new { message = "Categories API từ chối yêu cầu." });
            }

            return new ContentResult
            {
                Content = responseContent,
                ContentType = "application/json; charset=utf-8",
                StatusCode = (int)response.StatusCode
            };
        }
        catch (HttpRequestException exception)
        {
            _logger.LogWarning(exception, "Không thể xóa danh mục {CategoryId} qua Categories API tại {CategoriesApiUrl}.", id, categoryApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Categories API. Vui lòng thử lại sau."
            });
        }
    }
}

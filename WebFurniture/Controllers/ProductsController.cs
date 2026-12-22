using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Headers;
using System.Text.Json;

namespace WebFurniture.Controllers;

public class ProductsController : Controller
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<ProductsController> _logger;

    public ProductsController(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<ProductsController> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpGet("/Admin/Products")]
    public IActionResult Index()
    {
        return View();
    }

    [HttpGet("/Admin/ProductsData")]
    public async Task<IActionResult> ProductsData([FromQuery] int page = 1, CancellationToken cancellationToken = default)
    {
        if (page < 1)
        {
            return BadRequest(new { message = "Nomor trang phải lớn hơn 0." });
        }

        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var productsApiUrl = _configuration["AdminApi:ProductsUrl"] ?? "https://localhost:7279/api/Products/all";
        var querySeparator = productsApiUrl.Contains("?", StringComparison.Ordinal) ? "&" : "?";
        var pageUrl = $"{productsApiUrl}{querySeparator}page={page}";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Get, pageUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? JsonSerializer.Serialize(new { page, pageSize = 10, totalCount = 0, totalPages = 0, items = Array.Empty<object>() })
                    : JsonSerializer.Serialize(new { message = "Products API từ chối yêu cầu." });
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
            _logger.LogWarning(exception, "Không thể tải sản phẩm trang {Page} tại {ProductsApiUrl}.", page, pageUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Products API. Vui lòng thử lại sau."
            });
        }
    }
}

using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Headers;
using System.Text.Json;
using WebFurniture.Models;

namespace WebFurniture.Controllers;

public class AdminController : Controller
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AdminController> _logger;

    public AdminController(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<AdminController> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpGet("/Admin")]
    public IActionResult Index()
    {
        return View(new AdminDashboardViewModel());
    }

    [HttpGet("/Admin/Orders")]
    public IActionResult Orders()
    {
        return View(new AdminDashboardViewModel());
    }

    [HttpGet("/Admin/OrdersData")]
    public async Task<IActionResult> OrdersData(CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var ordersApiUrl = _configuration["AdminApi:OrdersUrl"] ?? "https://localhost:7279/api/Orders";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Get, ordersApiUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = JsonSerializer.Serialize(new
                {
                    message = response.IsSuccessStatusCode
                        ? "Orders API không trả về dữ liệu."
                        : "Orders API từ chối yêu cầu."
                });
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
            _logger.LogWarning(exception, "Không thể gọi Orders API tại {OrdersApiUrl}.", ordersApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Orders API. Vui lòng thử lại sau."
            });
        }
    }
}

using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace WebFurniture.Controllers;

public class SettingsController : Controller
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web);

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<SettingsController> _logger;

    public SettingsController(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<SettingsController> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpGet("/Admin/Settings")]
    public IActionResult Index()
    {
        return View();
    }

    [HttpGet("/Admin/StoreInformationData")]
    public async Task<IActionResult> StoreInformationData(CancellationToken cancellationToken)
    {
        if (!TryGetBearerAuthorization(out var authorization))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var storeInfoApiUrl = _configuration["AdminApi:StoreInformationUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/StoreInformation";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Get, storeInfoApiUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? "{}"
                    : JsonSerializer.Serialize(new { message = "StoreInformation API từ chối yêu cầu." });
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
            _logger.LogWarning(exception, "Không thể gọi StoreInformation API tại {StoreInfoApiUrl}.", storeInfoApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối StoreInformation API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpPut("/Admin/StoreInformationData")]
    public async Task<IActionResult> UpdateStoreInformation(
        [FromBody] StoreInformationUpdateRequest payload,
        CancellationToken cancellationToken)
    {
        if (!TryGetBearerAuthorization(out var authorization))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        if (payload is null)
        {
            return BadRequest(new { message = "Dữ liệu cửa hàng không hợp lệ." });
        }

        var storeInfoApiUrl = _configuration["AdminApi:StoreInformationUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/StoreInformation";

        try
        {
            var jsonBody = JsonSerializer.Serialize(new
            {
                storeName = payload.StoreName,
                contactEmail = payload.ContactEmail,
                phone = payload.Phone,
                address = payload.Address,
                timework = payload.Timework,
                facebook = payload.Facebook,
                tiktok = payload.Tiktok,
                longitude = payload.Longitude,
                latitude = payload.Latitude
            }, SerializerOptions);

            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Put, storeInfoApiUrl)
            {
                Content = new StringContent(jsonBody, Encoding.UTF8, "application/json")
            };
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? jsonBody
                    : JsonSerializer.Serialize(new { message = "StoreInformation API từ chối yêu cầu." });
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
            _logger.LogWarning(exception, "Không thể cập nhật thông tin cửa hàng tại {StoreInfoApiUrl}.", storeInfoApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối StoreInformation API. Vui lòng thử lại sau."
            });
        }
    }

    private bool TryGetBearerAuthorization(out AuthenticationHeaderValue? authorization)
    {
        authorization = null;
        return Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            && AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out authorization)
            && string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            && !string.IsNullOrWhiteSpace(authorization.Parameter);
    }

    public sealed class StoreInformationUpdateRequest
    {
        public string? StoreName { get; set; }
        public string? ContactEmail { get; set; }
        public string? Phone { get; set; }
        public string? Address { get; set; }
        public string? Timework { get; set; }
        public string? Facebook { get; set; }
        public string? Tiktok { get; set; }
        public double? Longitude { get; set; }
        public double? Latitude { get; set; }
    }
}

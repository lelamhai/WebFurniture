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

        var productsApiUrl = _configuration["AdminApi:ProductsUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Products/all";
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

    [HttpGet("/Admin/ProductsSearch")]
    public async Task<IActionResult> SearchProducts(
        [FromQuery] string? name,
        [FromQuery] int limit = 20,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest(new { message = "Vui lòng nhập tên sản phẩm cần tìm." });
        }

        if (limit < 1)
        {
            return BadRequest(new { message = "Số lượng kết quả phải lớn hơn 0." });
        }

        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var productsApiUrl = _configuration["AdminApi:ProductsCreateUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Products";
        var searchUrl = $"{productsApiUrl.TrimEnd('/')}/search?name={Uri.EscapeDataString(name.Trim())}&limit={limit}";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Get, searchUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? "[]"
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
            _logger.LogWarning(exception, "Không thể tìm kiếm sản phẩm với tên {ProductName} tại {ProductsApiUrl}.", name, searchUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Products API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpGet("/Admin/ProductsData/{id:int}")]
    public async Task<IActionResult> ProductData(int id, CancellationToken cancellationToken)
    {
        if (id < 1)
        {
            return BadRequest(new { message = "Mã sản phẩm không hợp lệ." });
        }

        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var productsApiUrl = _configuration["AdminApi:ProductsCreateUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Products";
        var productApiUrl = $"{productsApiUrl.TrimEnd('/')}/{id}";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Get, productApiUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? "{}"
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
            _logger.LogWarning(exception, "Không thể tải thông tin sản phẩm {ProductId} tại {ProductsApiUrl}.", id, productApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Products API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpPost("/Admin/ProductsData")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(20_000_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 20_000_000)]
    public async Task<IActionResult> CreateProduct(CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var form = await Request.ReadFormAsync(cancellationToken);
        if (!int.TryParse(form["CategoryId"].ToString(), out var categoryId) || categoryId < 1
            || string.IsNullOrWhiteSpace(form["ProductName"].ToString())
            || string.IsNullOrWhiteSpace(form["Price"].ToString())
            || string.IsNullOrWhiteSpace(form["StockQuantity"].ToString()))
        {
            return BadRequest(new { message = "Vui lòng nhập danh mục, tên, giá và số lượng tồn kho hợp lệ." });
        }

        var productsCreateUrl = _configuration["AdminApi:ProductsCreateUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Products";

        try
        {
            using var content = new MultipartFormDataContent();
            foreach (var field in form)
            {
                foreach (var value in field.Value)
                {
                    if (!string.IsNullOrWhiteSpace(value))
                    {
                        content.Add(new StringContent(value), field.Key);
                    }
                }

            }

            foreach (var file in form.Files)
            {
                if (file.Length == 0)
                {
                    continue;
                }

                var fileContent = new StreamContent(file.OpenReadStream());
                if (MediaTypeHeaderValue.TryParse(file.ContentType, out var mediaType))
                {
                    fileContent.Headers.ContentType = mediaType;
                }

                content.Add(fileContent, file.Name, Path.GetFileName(file.FileName));
            }

            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Post, productsCreateUrl)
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
            _logger.LogWarning(exception, "Không thể tạo sản phẩm tại {ProductsApiUrl}.", productsCreateUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Products API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpPut("/Admin/ProductsData/{id:int}")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(20_000_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 20_000_000)]
    public async Task<IActionResult> UpdateProduct(int id, CancellationToken cancellationToken)
    {
        if (id < 1)
        {
            return BadRequest(new { message = "Mã sản phẩm không hợp lệ." });
        }

        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var form = await Request.ReadFormAsync(cancellationToken);
        if (!int.TryParse(form["CategoryId"].ToString(), out var categoryId) || categoryId < 1
            || string.IsNullOrWhiteSpace(form["ProductName"].ToString())
            || string.IsNullOrWhiteSpace(form["Price"].ToString())
            || string.IsNullOrWhiteSpace(form["StockQuantity"].ToString()))
        {
            return BadRequest(new { message = "Vui lòng nhập danh mục, tên, giá và số lượng tồn kho hợp lệ." });
        }

        var productsApiUrl = _configuration["AdminApi:ProductsCreateUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Products";
        var productApiUrl = $"{productsApiUrl.TrimEnd('/')}/{id}";

        try
        {
            using var content = new MultipartFormDataContent();
            foreach (var field in form)
            {
                foreach (var value in field.Value)
                {
                    content.Add(new StringContent(value ?? string.Empty), field.Key);
                }
            }

            foreach (var file in form.Files)
            {
                if (file.Length == 0)
                {
                    continue;
                }

                var fileContent = new StreamContent(file.OpenReadStream());
                if (MediaTypeHeaderValue.TryParse(file.ContentType, out var mediaType))
                {
                    fileContent.Headers.ContentType = mediaType;
                }

                content.Add(fileContent, file.Name, Path.GetFileName(file.FileName));
            }

            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Put, productApiUrl)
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
            _logger.LogWarning(exception, "Không thể cập nhật sản phẩm {ProductId} tại {ProductsApiUrl}.", id, productApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Products API. Vui lòng thử lại sau."
            });
        }
    }

    [HttpDelete("/Admin/ProductsData/{id:int}")]
    public async Task<IActionResult> DeleteProduct(int id, CancellationToken cancellationToken)
    {
        if (id < 1)
        {
            return BadRequest(new { message = "Mã sản phẩm không hợp lệ." });
        }

        if (!Request.Headers.TryGetValue("Authorization", out var authorizationValues)
            || !AuthenticationHeaderValue.TryParse(authorizationValues.ToString(), out var authorization)
            || !string.Equals(authorization.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase)
            || string.IsNullOrWhiteSpace(authorization.Parameter))
        {
            return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
        }

        var productsApiUrl = _configuration["AdminApi:ProductsCreateUrl"] ?? "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/Products";
        var productApiUrl = $"{productsApiUrl.TrimEnd('/')}/{id}";

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Delete, productApiUrl);
            request.Headers.Authorization = authorization;

            using var response = await httpClient.SendAsync(request, cancellationToken);
            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(responseContent))
            {
                responseContent = response.IsSuccessStatusCode
                    ? JsonSerializer.Serialize(new { message = "Xóa sản phẩm thành công" })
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
            _logger.LogWarning(exception, "Không thể xóa sản phẩm {ProductId} tại {ProductsApiUrl}.", id, productApiUrl);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                message = "Không thể kết nối Products API. Vui lòng thử lại sau."
            });
        }
    }
}

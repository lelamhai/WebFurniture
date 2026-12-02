using System.Text.Json.Serialization;

namespace WebFurniture.Models;

public sealed class AdminDashboardViewModel
{
    public int TotalOrderCount { get; set; }
    public bool OrdersLoaded { get; set; }
    public string? OrdersErrorMessage { get; set; }
    public List<AdminOrderDto> Orders { get; set; } = [];
}

public sealed class OrdersApiResponse
{
    [JsonPropertyName("message")]
    public string? Message { get; set; }

    [JsonPropertyName("totalCount")]
    public int TotalCount { get; set; }

    [JsonPropertyName("count")]
    public int Count { get; set; }

    [JsonPropertyName("orders")]
    public List<AdminOrderDto> Orders { get; set; } = [];
}

public sealed class AdminOrderDto
{
    [JsonPropertyName("orderId")]
    public int OrderId { get; set; }

    [JsonPropertyName("orderStatus")]
    public string? OrderStatus { get; set; }

    [JsonPropertyName("totalAmount")]
    public decimal TotalAmount { get; set; }

    [JsonPropertyName("shippingAddress")]
    public string? ShippingAddress { get; set; }

    [JsonPropertyName("deliveryDate")]
    public DateTime? DeliveryDate { get; set; }

    [JsonPropertyName("deliveryTimeSlot")]
    public string? DeliveryTimeSlot { get; set; }

    [JsonPropertyName("paymentGateway")]
    public string? PaymentGateway { get; set; }

    [JsonPropertyName("paymentStatus")]
    public string? PaymentStatus { get; set; }

    [JsonPropertyName("createdAt")]
    public DateTime? CreatedAt { get; set; }

    [JsonPropertyName("itemCount")]
    public int ItemCount { get; set; }
}

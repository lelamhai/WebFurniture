using Microsoft.AspNetCore.Mvc;

namespace WebFurniture.Controllers;

public class OrdersController : Controller
{
    [HttpGet("/Admin/Orders")]
    public IActionResult Index()
    {
        return View();
    }
}

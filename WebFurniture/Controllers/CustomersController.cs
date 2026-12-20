using Microsoft.AspNetCore.Mvc;

namespace WebFurniture.Controllers;

public class CustomersController : Controller
{
    [HttpGet("/Admin/Customers")]
    public IActionResult Index()
    {
        return View();
    }
}

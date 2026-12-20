using Microsoft.AspNetCore.Mvc;

namespace WebFurniture.Controllers;

public class ProductsController : Controller
{
    [HttpGet("/Admin/Products")]
    public IActionResult Index()
    {
        return View();
    }
}

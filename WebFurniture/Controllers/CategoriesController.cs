using Microsoft.AspNetCore.Mvc;

namespace WebFurniture.Controllers;

public class CategoriesController : Controller
{
    [HttpGet("/Admin/Categories")]
    public IActionResult Index()
    {
        return View();
    }
}

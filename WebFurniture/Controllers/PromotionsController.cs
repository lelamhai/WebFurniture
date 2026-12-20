using Microsoft.AspNetCore.Mvc;

namespace WebFurniture.Controllers;

public class PromotionsController : Controller
{
    [HttpGet("/Admin/Promotions")]
    public IActionResult Index()
    {
        return View();
    }
}

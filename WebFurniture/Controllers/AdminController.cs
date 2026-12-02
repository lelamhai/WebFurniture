using Microsoft.AspNetCore.Mvc;

namespace WebFurniture.Controllers;

public class AdminController : Controller
{
    [HttpGet("/Admin")]
    public IActionResult Index()
    {
        return View();
    }
}

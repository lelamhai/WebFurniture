using Microsoft.AspNetCore.Mvc;

namespace WebFurniture.Controllers;

public class StatisticsController : Controller
{
    [HttpGet("/Admin/Statistics")]
    public IActionResult Index()
    {
        return View();
    }
}

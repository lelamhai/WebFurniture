using Microsoft.AspNetCore.Mvc;

namespace WebFurniture.Controllers;

public class SettingsController : Controller
{
    [HttpGet("/Admin/Settings")]
    public IActionResult Index()
    {
        return View();
    }
}

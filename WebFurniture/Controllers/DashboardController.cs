using Microsoft.AspNetCore.Mvc;
using WebFurniture.Models;

namespace WebFurniture.Controllers;

public class DashboardController : Controller
{
    [HttpGet("/Admin")]
    [HttpGet("/Admin/Dashboard")]
    public IActionResult Index()
    {
        return View("~/Views/Admin/Index.cshtml", new AdminDashboardViewModel());
    }
}

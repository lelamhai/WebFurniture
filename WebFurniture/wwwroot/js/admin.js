(() => {
    const adminPage = document.querySelector("[data-admin-page]");
    if (!adminPage) {
        return;
    }

    if (!window.webFurnitureAuth?.hasRole(1)) {
        window.location.replace("/Account/Login?accessDenied=1");
        return;
    }

    adminPage.hidden = false;

    const sidebar = document.querySelector("#admin-sidebar");
    const menuToggle = document.querySelector("[data-menu-toggle]");
    const sidebarOverlay = document.querySelector("[data-sidebar-overlay]");
    const navLinks = document.querySelectorAll(".admin-nav__link");

    function setSidebarOpen(isOpen) {
        adminPage.classList.toggle("is-sidebar-open", isOpen);
        sidebarOverlay?.classList.toggle("is-visible", isOpen);
        menuToggle?.setAttribute("aria-expanded", String(isOpen));
    }

    menuToggle?.addEventListener("click", () => {
        setSidebarOpen(!adminPage.classList.contains("is-sidebar-open"));
    });

    sidebarOverlay?.addEventListener("click", () => setSidebarOpen(false));

    sidebar?.addEventListener("click", (event) => {
        if (event.target.closest(".admin-nav__link")) {
            setSidebarOpen(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            setSidebarOpen(false);
        }
    });

    navLinks.forEach((link) => {
        link.addEventListener("click", () => {
            navLinks.forEach((navLink) => {
                navLink.classList.remove("is-active");
                navLink.removeAttribute("aria-current");
            });
            link.classList.add("is-active");
            link.setAttribute("aria-current", "page");
        });
    });

    document.querySelectorAll("[data-range]").forEach((button) => {
        button.addEventListener("click", () => {
            document.querySelectorAll("[data-range]").forEach((rangeButton) => {
                const isActive = rangeButton === button;
                rangeButton.classList.toggle("is-active", isActive);
                rangeButton.setAttribute("aria-pressed", String(isActive));
            });
        });
    });

    const searchInput = document.querySelector("[data-admin-search]");
    const orderRows = document.querySelectorAll("[data-order-rows] tr");

    searchInput?.addEventListener("input", () => {
        const searchTerm = searchInput.value.trim().toLocaleLowerCase("vi");
        orderRows.forEach((row) => {
            row.hidden = !row.textContent.toLocaleLowerCase("vi").includes(searchTerm);
        });
    });
})();

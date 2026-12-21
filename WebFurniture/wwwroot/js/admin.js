(() => {
    const adminPage = document.querySelector("[data-admin-page]");
    if (!adminPage) {
        return;
    }

    if (!window.webFurnitureAuth?.hasRole([1, 2, 3])) {
        window.location.replace("/Account/Login?accessDenied=1");
        return;
    }

    renderCurrentUser();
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

    function renderCurrentUser() {
        let user = {};
        try {
            user = JSON.parse(sessionStorage.getItem("webFurnitureUser") || "{}");
        } catch {
            user = {};
        }

        const fullName = user.fullName?.trim() || user.email || "Quản trị viên";
        const email = user.email || "Quản trị viên";
        const initial = Array.from(fullName)[0]?.toLocaleUpperCase("vi") || "A";

        document.querySelectorAll("[data-user-name]").forEach((element) => {
            element.textContent = fullName;
        });
        document.querySelectorAll("[data-user-email]").forEach((element) => {
            element.textContent = email;
        });
        document.querySelectorAll("[data-user-avatar]").forEach((element) => {
            element.textContent = initial;
            if (!user.avatar) {
                return;
            }

            try {
                const avatarUrl = new URL(user.avatar, window.location.origin);
                if (!["http:", "https:"].includes(avatarUrl.protocol)) {
                    return;
                }

                const image = document.createElement("img");
                image.className = "admin-avatar__image";
                image.alt = "";
                image.src = avatarUrl.href;
                image.addEventListener("error", () => image.remove(), { once: true });
                element.append(image);
            } catch {
                return;
            }
        });

        document.querySelectorAll(".admin-profile").forEach((element) => {
            element.setAttribute("aria-label", `Tài khoản ${fullName}`);
        });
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
    const categorySearchInput = document.querySelector("[data-category-search]");
    const searchableRows = adminPage.hasAttribute("data-category-page")
        ? document.querySelectorAll("[data-category-row]")
        : adminPage.hasAttribute("data-section-page")
            ? document.querySelectorAll("[data-admin-row]")
            : document.querySelectorAll("[data-order-rows] tr[data-order-id]");

    function filterRows(input) {
        const searchTerm = input.value.trim().toLocaleLowerCase("vi");
        searchableRows.forEach((row) => {
            row.hidden = !row.textContent.toLocaleLowerCase("vi").includes(searchTerm);
        });
    }

    searchInput?.addEventListener("input", () => filterRows(searchInput));
    categorySearchInput?.addEventListener("input", () => filterRows(categorySearchInput));

    if (adminPage.dataset.ordersEndpoint) {
        loadOrders();
    }

    async function loadOrders() {
        const token = localStorage.getItem("authToken");
        if (!token) {
            showOrdersError("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        try {
            const response = await fetch(adminPage.dataset.ordersEndpoint || "/Admin/OrdersData", {
                method: "GET",
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store"
            });
            const responseText = await response.text();
            let result;

            try {
                result = responseText ? JSON.parse(responseText) : null;
            } catch {
                throw new Error("Orders API trả về dữ liệu JSON không hợp lệ.");
            }

            if (!response.ok) {
                throw new Error(result?.message || result?.title || "Không thể tải đơn hàng từ Orders API.");
            }

            if (!result || !Array.isArray(result.orders)) {
                throw new Error("Orders API không trả về danh sách đơn hàng hợp lệ.");
            }

            renderOrders(result.orders);
            const totalCount = Number.isFinite(Number(result.totalCount)) ? Number(result.totalCount) : result.orders.length;
            document.querySelectorAll("[data-orders-total], [data-total-orders]").forEach((element) => {
                element.textContent = totalCount.toLocaleString("vi-VN");
            });
            document.querySelectorAll("[data-loaded-orders]").forEach((element) => {
                element.textContent = `${result.orders.length.toLocaleString("vi-VN")} bản ghi được tải`;
            });
            document.querySelectorAll("[data-orders-total-label]").forEach((element) => {
                element.textContent = `${totalCount.toLocaleString("vi-VN")} đơn`;
            });
            document.querySelectorAll("[data-orders-summary]").forEach((element) => {
                element.textContent = `Đang hiển thị ${result.orders.length.toLocaleString("vi-VN")} đơn hàng được API trả về.`;
            });
        } catch (error) {
            showOrdersError(error.message || "Không thể tải đơn hàng. Vui lòng thử lại.");
        }
    }

    function renderOrders(orders) {
        document.querySelectorAll("[data-order-rows]").forEach((tbody) => {
            tbody.replaceChildren();
            if (orders.length === 0) {
                addMessageRow(tbody, "Chưa có đơn hàng nào.");
                return;
            }

            orders.forEach((order) => {
                const row = document.createElement("tr");
                row.dataset.orderId = String(order.orderId ?? "");

                const orderCell = document.createElement("td");
                orderCell.className = "admin-order-id";
                appendText(orderCell, "strong", `#${order.orderId ?? "—"}`);
                appendText(orderCell, "small", order.shippingAddress || "—");
                orderCell.lastElementChild.title = order.shippingAddress || "";
                row.append(orderCell);

                const dateCell = document.createElement("td");
                dateCell.append(document.createTextNode(formatDate(order.createdAt)));
                appendText(dateCell, "small", `${formatDate(order.deliveryDate)} · ${order.deliveryTimeSlot || "—"}`);
                row.append(dateCell);

                const itemCell = document.createElement("td");
                itemCell.append(document.createTextNode(String(order.itemCount ?? 0)));
                appendText(itemCell, "small", "sản phẩm");
                row.append(itemCell);

                const totalCell = document.createElement("td");
                totalCell.className = "admin-order-total";
                totalCell.textContent = `${Number(order.totalAmount || 0).toLocaleString("vi-VN")} ₫`;
                row.append(totalCell);

                const paymentCell = document.createElement("td");
                paymentCell.append(document.createTextNode(order.paymentGateway || "—"));
                appendText(paymentCell, "small", order.paymentStatus || "—");
                row.append(paymentCell);

                const statusCell = document.createElement("td");
                const status = order.orderStatus || "Không rõ";
                const statusLabel = document.createElement("span");
                statusLabel.className = `admin-status ${getStatusClass(status)}`;
                statusLabel.textContent = status;
                statusCell.append(statusLabel);
                row.append(statusCell);

                tbody.append(row);
            });
        });

        searchInput?.dispatchEvent(new Event("input"));
    }

    function getStatusClass(status) {
        const normalized = String(status).toLocaleLowerCase("vi");
        if (normalized.includes("pending") || normalized.includes("chờ")) {
            return "admin-status--pending";
        }
        if (normalized.includes("completed") || normalized.includes("complete") || normalized.includes("hoàn")) {
            return "admin-status--complete";
        }
        if (["shipping", "installing", "processing", "giao", "xử lý"].some((value) => normalized.includes(value))) {
            return "admin-status--shipping";
        }
        return "admin-status--neutral";
    }

    function formatDate(value) {
        if (!value) {
            return "—";
        }

        const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
            ? new Date(`${value}T00:00:00`)
            : new Date(value);
        return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("vi-VN").format(date);
    }

    function appendText(parent, tagName, text) {
        const element = document.createElement(tagName);
        element.textContent = text;
        parent.append(element);
        return element;
    }

    function addMessageRow(tbody, message) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.className = "admin-table-message";
        cell.colSpan = 6;
        cell.textContent = message;
        row.append(cell);
        tbody.append(row);
    }

    function showOrdersError(message) {
        document.querySelectorAll("[data-order-rows]").forEach((tbody) => {
            tbody.replaceChildren();
            addMessageRow(tbody, message);
        });
        document.querySelectorAll("[data-orders-summary], [data-loaded-orders]").forEach((element) => {
            element.textContent = message;
        });
        document.querySelectorAll("[data-orders-total-label]").forEach((element) => {
            element.textContent = "Lỗi API";
        });
    }
})();

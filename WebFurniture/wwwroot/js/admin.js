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
            closeCategoryPopup(categoryAddDrawer, categoryAddOverlay);
            closeCategoryPopup(categoryEditDrawer, categoryEditOverlay);
            closeCategoryDeleteConfirmation();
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
    const ordersSearchInput = document.querySelector("[data-orders-search]");
    const ordersStatusFilter = document.querySelector("[data-orders-status-filter]");
    const categorySearchInput = document.querySelector("[data-category-search]");
    const categoriesPage = document.querySelector("[data-categories-endpoint]");
    const categoryAddButton = document.querySelector("[data-category-add]");
    const categoryAddDrawer = document.querySelector("#category-drawer");
    const categoryAddOverlay = document.querySelector("[data-category-drawer-overlay]");
    const categoryAddForm = document.querySelector("[data-category-form]");
    const categoryAddFormMessage = document.querySelector("[data-category-form-message]");
    const categoryAddSubmitButton = document.querySelector("[data-category-submit]");
    const categoryAddNameInput = categoryAddForm?.querySelector("input[name='CategoryName']");
    const categoryEditDrawer = document.querySelector("#category-edit-drawer");
    const categoryEditOverlay = document.querySelector("[data-category-edit-overlay]");
    const categoryDeleteConfirmation = document.querySelector("#category-delete-confirmation");
    const categoryDeleteOverlay = document.querySelector("[data-category-delete-overlay]");
    const categoryDeletePrompt = document.querySelector("[data-category-delete-prompt]");
    const categoryDeleteMessage = document.querySelector("[data-category-delete-message]");
    const categoryDeleteYesButton = document.querySelector("[data-category-delete-yes]");
    const categoryDeleteNoButton = document.querySelector("[data-category-delete-no]");
    const categoryEditForm = document.querySelector("[data-category-edit-form]");
    const categoryEditFormMessage = document.querySelector("[data-category-edit-form-message]");
    const categoryEditNameInput = categoryEditForm?.querySelector("input[name='CategoryName']");
    const categoryEditImageInput = categoryEditForm?.querySelector("input[name='ImageUrl']");
    const categoryDetailLoading = document.querySelector("[data-category-detail-loading]");
    const categoryEditSubmitButton = document.querySelector("[data-category-edit-submit]");
    const categoryEditNotice = document.querySelector("[data-category-edit-notice]");
    const categoryCurrentImage = document.querySelector("[data-category-current-image]");
    const categoryCurrentImagePreview = document.querySelector("[data-category-current-image-preview]");
    const categoryCurrentImageEmpty = document.querySelector("[data-category-current-image-empty]");
    const orderDetailsDialog = document.querySelector("[data-order-details-dialog]");
    const orderDetailsById = new Map();
    const categoriesById = new Map();
    const categoryPopupStates = new Map();
    let editingCategory = null;
    let deletingCategory = null;
    let categorySearchTimer = null;
    let orderSearchTimer = null;
    let ordersSearchActive = false;
    let categoryRequestId = 0;
    let currentOrdersPage = 1;
    let ordersPageSize = 10;
    let ordersRequestId = 0;
    const orderFunctionOptions = [
        { value: "Pending", label: "Chờ xác nhận đơn" },
        { value: "Confirmed", label: "Xác nhận đơn" },
        { value: "Processing", label: "Chuẩn bị hàng" },
        { value: "Shipping", label: "Đang giao hàng" },
        { value: "Delivered", label: "Đã giao" },
        { value: "Cancelled", label: "Hủy đơn" }
    ];

    adminPage.addEventListener("click", (event) => {
        const orderViewButton = event.target.closest("[data-order-view]");
        if (orderViewButton) {
            const order = orderDetailsById.get(orderViewButton.dataset.orderView);
            if (order) {
                showOrderDetails(order);
            }
            return;
        }

        if (event.target.closest("[data-order-details-close]")) {
            orderDetailsDialog?.close();
            return;
        }

        const pageButton = event.target.closest("[data-orders-page]");
        if (!pageButton || pageButton.disabled || !adminPage.dataset.ordersEndpoint) {
            return;
        }

        loadOrders(pageButton.dataset.ordersPage === "next"
            ? currentOrdersPage + 1
            : currentOrdersPage - 1);
    });

    orderDetailsDialog?.addEventListener("click", (event) => {
        if (event.target === orderDetailsDialog) {
            orderDetailsDialog.close();
        }
    });

    adminPage.addEventListener("change", async (event) => {
        const statusSelect = event.target.closest(".admin-order-function-select");
        const row = statusSelect?.closest("tr[data-order-id]");
        if (!statusSelect || !row) {
            return;
        }

        const previousStatus = row.dataset.orderStatus;
        const requestedStatus = statusSelect.value;
        if (!requestedStatus || requestedStatus === previousStatus) {
            return;
        }

        const token = localStorage.getItem("authToken");
        if (!token) {
            statusSelect.value = previousStatus;
            window.alert("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        statusSelect.disabled = true;
        try {
            const ordersApiUrl = adminPage.dataset.ordersEndpoint || "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/orders";
            const endpoint = new URL(`${ordersApiUrl.replace(/\/+$/, "")}/${encodeURIComponent(row.dataset.orderId)}/status`);
            const response = await fetch(endpoint, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ orderStatus: requestedStatus })
            });
            const responseText = await response.text();
            let result;

            try {
                result = responseText ? JSON.parse(responseText) : null;
            } catch {
                throw new Error("Orders API trả về dữ liệu JSON không hợp lệ.");
            }

            if (!response.ok) {
                throw new Error(result?.message || result?.title || "Không thể cập nhật trạng thái đơn hàng.");
            }

            const updatedStatus = String(result?.orderStatus || requestedStatus);
            row.dataset.orderStatus = updatedStatus;
            statusSelect.value = updatedStatus;
            const statusLabel = row.querySelector(".admin-order-status");
            if (statusLabel) {
                statusLabel.textContent = updatedStatus;
            }

            const updateMessage = document.createElement("small");
            updateMessage.className = "admin-order-update-message";
            updateMessage.setAttribute("role", "status");
            updateMessage.textContent = result?.message || "Cập nhật trạng thái đơn hàng thành công.";
            statusSelect.parentElement.append(updateMessage);
            window.setTimeout(() => updateMessage.remove(), 4000);
        } catch (error) {
            statusSelect.value = previousStatus;
            window.alert(error.message || "Không thể cập nhật trạng thái đơn hàng. Vui lòng thử lại.");
        } finally {
            statusSelect.disabled = false;
        }
    });

    document.querySelectorAll("[data-admin-logout]").forEach((button) => {
        button.addEventListener("click", () => {
            localStorage.removeItem("authToken");
            sessionStorage.removeItem("webFurnitureRoleId");
            sessionStorage.removeItem("webFurnitureUser");
            window.location.replace("/Account/Login");
        });
    });

    categoryAddButton?.addEventListener("click", openAddCategoryDrawer);
    categoryAddOverlay?.addEventListener("click", () => closeCategoryPopup(categoryAddDrawer, categoryAddOverlay));
    categoryEditOverlay?.addEventListener("click", () => closeCategoryPopup(categoryEditDrawer, categoryEditOverlay));
    categoryDeleteOverlay?.addEventListener("click", closeCategoryDeleteConfirmation);
    categoryDeleteNoButton?.addEventListener("click", closeCategoryDeleteConfirmation);
    categoryDeleteYesButton?.addEventListener("click", deleteSelectedCategory);
    document.querySelectorAll("[data-category-add-close]").forEach((button) => {
        button.addEventListener("click", () => closeCategoryPopup(categoryAddDrawer, categoryAddOverlay));
    });
    document.querySelectorAll("[data-category-edit-close]").forEach((button) => {
        button.addEventListener("click", () => closeCategoryPopup(categoryEditDrawer, categoryEditOverlay));
    });
    document.querySelector("[data-category-rows]")?.addEventListener("click", (event) => {
        const editButton = event.target.closest("[data-category-edit]");
        const deleteButton = event.target.closest("[data-category-delete]");
        if (editButton) {
            const category = categoriesById.get(editButton.dataset.categoryEdit);
            if (category) {
                loadCategoryForEdit(category.categoryId, editButton);
            }
            return;
        }

        if (!deleteButton) {
            return;
        }

        const category = categoriesById.get(deleteButton.dataset.categoryDelete);
        if (category) {
            openCategoryDeleteConfirmation(category, deleteButton);
        }
    });

    function openCategoryDeleteConfirmation(category, trigger) {
        deletingCategory = { category, trigger };
        categoryDeletePrompt.textContent = `Bạn có chắc muốn xóa danh mục "${category.categoryName ?? ""}" không?`;
        categoryDeleteMessage.hidden = true;
        categoryDeleteYesButton.disabled = false;
        categoryDeleteYesButton.textContent = "Đồng ý";
        categoryDeleteConfirmation.hidden = false;
        categoryDeleteOverlay.hidden = false;
        document.body.classList.add("admin-category-drawer-open");
        window.requestAnimationFrame(() => {
            categoryDeleteConfirmation.classList.add("is-open");
            categoryDeleteOverlay.classList.add("is-open");
            categoryDeleteConfirmation.setAttribute("aria-hidden", "false");
            categoryDeleteYesButton.focus();
        });
    }

    function closeCategoryDeleteConfirmation() {
        if (!categoryDeleteConfirmation || categoryDeleteConfirmation.hidden) {
            return;
        }

        categoryDeleteConfirmation.classList.remove("is-open");
        categoryDeleteOverlay.classList.remove("is-open");
        categoryDeleteConfirmation.setAttribute("aria-hidden", "true");
        window.setTimeout(() => {
            if (categoryDeleteConfirmation.classList.contains("is-open")) {
                return;
            }

            categoryDeleteConfirmation.hidden = true;
            categoryDeleteOverlay.hidden = true;
            if (categoryAddDrawer.hidden && categoryEditDrawer.hidden) {
                document.body.classList.remove("admin-category-drawer-open");
            }
            deletingCategory?.trigger?.focus();
            deletingCategory = null;
        }, 250);
    }

    async function deleteSelectedCategory() {
        if (!deletingCategory || categoryDeleteYesButton.disabled) {
            return;
        }

        const categoryId = deletingCategory.category.categoryId;
        const token = localStorage.getItem("authToken");
        if (!token) {
            showCategoryDeleteMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        categoryDeleteYesButton.disabled = true;
        categoryDeleteYesButton.textContent = "Đang xóa...";
        categoryDeleteMessage.hidden = true;
        try {
            const response = await fetch(`${categoriesPage.dataset.categoriesEndpoint}/${encodeURIComponent(categoryId)}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            const responseText = await response.text();
            let result = {};

            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch {
                    result = { message: responseText };
                }
            }

            if (!response.ok) {
                throw new Error(result.message || result.title || "Không thể xóa danh mục.");
            }

            showCategoryDeleteMessage(result.message || "Xóa danh mục thành công", true);
            await loadCategories();
            window.setTimeout(closeCategoryDeleteConfirmation, 900);
        } catch (error) {
            showCategoryDeleteMessage(error.message || "Không thể xóa danh mục. Vui lòng thử lại.");
            categoryDeleteYesButton.disabled = false;
            categoryDeleteYesButton.textContent = "Đồng ý";
        }
    }

    function showCategoryDeleteMessage(text, isSuccess = false) {
        categoryDeleteMessage.textContent = text;
        categoryDeleteMessage.classList.toggle("is-success", isSuccess);
        categoryDeleteMessage.classList.toggle("is-error", !isSuccess);
        categoryDeleteMessage.hidden = false;
    }

    async function loadCategoryForEdit(categoryId, trigger) {
        categoryEditForm.reset();
        categoryEditFormMessage.hidden = true;
        categoryDetailLoading.hidden = false;
        categoryEditNotice.hidden = true;
        categoryEditNameInput.disabled = true;
        categoryEditImageInput.disabled = true;
        categoryEditSubmitButton.disabled = true;
        categoryCurrentImage.hidden = true;
        categoryCurrentImagePreview.hidden = true;
        categoryCurrentImageEmpty.hidden = true;
        categoryCurrentImagePreview.removeAttribute("src");
        editingCategory = { categoryId };
        openCategoryPopup(
            categoryEditDrawer,
            categoryEditOverlay,
            trigger,
            categoryEditDrawer.querySelector("[data-category-edit-close]")
        );

        const token = localStorage.getItem("authToken");
        if (!token) {
            categoryDetailLoading.hidden = true;
            showCategoryEditFormMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        try {
            const response = await fetch(`${categoriesPage.dataset.categoriesEndpoint}/${encodeURIComponent(categoryId)}`, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store"
            });
            const responseText = await response.text();
            let result;

            try {
                result = responseText ? JSON.parse(responseText) : null;
            } catch {
                throw new Error("Categories API trả về dữ liệu JSON không hợp lệ.");
            }

            if (!response.ok) {
                const validationErrors = result?.errors && typeof result.errors === "object"
                    ? Object.values(result.errors).flat().join(" ")
                    : "";
                throw new Error(result?.message || result?.title || validationErrors || "Không thể tải thông tin danh mục.");
            }

            if (!result || typeof result !== "object" || Array.isArray(result)) {
                throw new Error("Categories API không trả về thông tin danh mục hợp lệ.");
            }

            editingCategory = result;
            categoryEditNameInput.value = result.categoryName ?? "";
            categoryDetailLoading.hidden = true;
            categoryEditNotice.hidden = false;
            categoryEditNameInput.disabled = false;
            categoryEditImageInput.disabled = false;
            categoryEditSubmitButton.disabled = false;
            updateCurrentCategoryImage(result);
        } catch (error) {
            categoryDetailLoading.hidden = true;
            showCategoryEditFormMessage(error.message || "Không thể tải thông tin danh mục.");
        }
    }

    function openAddCategoryDrawer() {
        categoryAddForm.reset();
        categoryAddFormMessage.hidden = true;
        categoryAddSubmitButton.disabled = false;
        categoryAddSubmitButton.textContent = "Lưu";
        openCategoryPopup(categoryAddDrawer, categoryAddOverlay, categoryAddButton, categoryAddNameInput);
    }

    function openCategoryPopup(drawer, overlay, trigger, focusTarget) {
        if (!drawer || !overlay) {
            return;
        }

        categoryPopupStates.set(drawer, {
            trigger,
            returnFocus: document.activeElement
        });

        drawer.hidden = false;
        overlay.hidden = false;
        document.body.classList.add("admin-category-drawer-open");
        window.requestAnimationFrame(() => {
            drawer.classList.add("is-open");
            overlay.classList.add("is-open");
            drawer.setAttribute("aria-hidden", "false");
            trigger?.setAttribute("aria-expanded", "true");
            focusTarget?.focus();
        });
    }

    function updateCurrentCategoryImage(category) {
        if (!categoryCurrentImage) {
            return;
        }

        categoryCurrentImage.hidden = false;
        categoryCurrentImagePreview.hidden = true;
        categoryCurrentImageEmpty.hidden = true;
        categoryCurrentImagePreview.removeAttribute("src");

        const imageUrl = getCategoryImageUrl(category.imageUrl);
        if (imageUrl) {
            categoryCurrentImagePreview.src = imageUrl;
            categoryCurrentImagePreview.alt = `Ảnh hiện tại của ${category.categoryName ?? "danh mục"}`;
            categoryCurrentImagePreview.hidden = false;
        } else {
            categoryCurrentImageEmpty.hidden = false;
        }
    }

    function closeCategoryPopup(drawer, overlay) {
        if (!drawer || drawer.hidden) {
            return;
        }

        const state = categoryPopupStates.get(drawer);
        drawer.classList.remove("is-open");
        overlay?.classList.remove("is-open");
        drawer.setAttribute("aria-hidden", "true");
        state?.trigger?.setAttribute("aria-expanded", "false");
        window.setTimeout(() => {
            if (drawer.classList.contains("is-open")) {
                return;
            }

            drawer.hidden = true;
            if (overlay) {
                overlay.hidden = true;
            }
            if (categoryAddDrawer.hidden && categoryEditDrawer.hidden) {
                document.body.classList.remove("admin-category-drawer-open");
            }
            state?.returnFocus?.focus();
            categoryPopupStates.delete(drawer);
            if (drawer === categoryEditDrawer) {
                editingCategory = null;
            }
        }, 250);
    }

    function showCategoryAddFormMessage(text, isSuccess = false) {
        if (!categoryAddFormMessage) {
            return;
        }

        categoryAddFormMessage.textContent = text;
        categoryAddFormMessage.classList.toggle("is-success", isSuccess);
        categoryAddFormMessage.classList.toggle("is-error", !isSuccess);
        categoryAddFormMessage.hidden = false;
    }

    function showCategoryEditFormMessage(text, isSuccess = false) {
        categoryEditFormMessage.textContent = text;
        categoryEditFormMessage.classList.toggle("is-success", isSuccess);
        categoryEditFormMessage.classList.toggle("is-error", !isSuccess);
        categoryEditFormMessage.hidden = false;
    }

    categoryAddForm?.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!categoryAddForm.reportValidity()) {
            return;
        }

        const token = localStorage.getItem("authToken");
        if (!token) {
            showCategoryAddFormMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        const originalButtonMarkup = categoryAddSubmitButton.innerHTML;
        categoryAddSubmitButton.disabled = true;
        categoryAddSubmitButton.textContent = "Đang lưu...";
        categoryAddFormMessage.hidden = true;

        try {
            const response = await fetch(categoriesPage.dataset.categoriesEndpoint, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                body: new FormData(categoryAddForm)
            });
            const responseText = await response.text();
            let result = {};

            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch {
                    result = { message: responseText };
                }
            }

            if (!response.ok) {
                const validationErrors = result.errors && typeof result.errors === "object"
                    ? Object.values(result.errors).flat().join(" ")
                    : "";
                throw new Error(result.message || result.title || validationErrors || "Không thể thêm danh mục.");
            }

            showCategoryAddFormMessage("Đã thêm danh mục thành công.", true);
            await loadCategories();
            categoryAddForm.reset();
            window.setTimeout(() => closeCategoryPopup(categoryAddDrawer, categoryAddOverlay), 700);
        } catch (error) {
            showCategoryAddFormMessage(error.message || "Không thể thêm danh mục. Vui lòng thử lại.");
        } finally {
            categoryAddSubmitButton.disabled = false;
            categoryAddSubmitButton.innerHTML = originalButtonMarkup;
        }
    });

    categoryEditForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!categoryEditForm.reportValidity()) {
            return;
        }

        if (!editingCategory?.categoryId) {
            showCategoryEditFormMessage("Không xác định được danh mục cần cập nhật.");
            return;
        }

        const token = localStorage.getItem("authToken");
        if (!token) {
            showCategoryEditFormMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        const originalButtonMarkup = categoryEditSubmitButton.innerHTML;
        categoryEditSubmitButton.disabled = true;
        categoryEditSubmitButton.textContent = "Đang cập nhật...";
        categoryEditFormMessage.hidden = true;
        categoryEditNotice.hidden = true;

        try {
            const response = await fetch(`${categoriesPage.dataset.categoriesEndpoint}/${encodeURIComponent(editingCategory.categoryId)}`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}` },
                body: new FormData(categoryEditForm)
            });
            const responseText = await response.text();
            let result = {};

            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch {
                    result = { message: responseText };
                }
            }

            if (!response.ok) {
                const validationErrors = result.errors && typeof result.errors === "object"
                    ? Object.values(result.errors).flat().join(" ")
                    : "";
                throw new Error(result.message || result.title || validationErrors || "Không thể cập nhật danh mục.");
            }

            showCategoryEditFormMessage("Đã cập nhật danh mục thành công.", true);
            await loadCategories();
            window.setTimeout(() => closeCategoryPopup(categoryEditDrawer, categoryEditOverlay), 700);
        } catch (error) {
            showCategoryEditFormMessage(error.message || "Không thể cập nhật danh mục. Vui lòng thử lại.");
        } finally {
            categoryEditSubmitButton.disabled = false;
            categoryEditSubmitButton.innerHTML = originalButtonMarkup;
        }
    });

    function trapCategoryPopupFocus(drawer, event) {
        if (event.key !== "Tab") {
            return;
        }

        const focusableElements = [...drawer.querySelectorAll("button:not(:disabled), input:not(:disabled)")];
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    }

    categoryAddDrawer?.addEventListener("keydown", (event) => trapCategoryPopupFocus(categoryAddDrawer, event));
    categoryEditDrawer?.addEventListener("keydown", (event) => trapCategoryPopupFocus(categoryEditDrawer, event));

    function filterRows(input, selector = adminPage.hasAttribute("data-section-page")
        ? "[data-admin-row]"
        : "[data-order-rows] tr[data-order-id]") {
        const searchTerm = input.value.trim().toLocaleLowerCase("vi");
        document.querySelectorAll(selector).forEach((row) => {
            row.hidden = !row.textContent.toLocaleLowerCase("vi").includes(searchTerm);
        });
    }

    searchInput?.addEventListener("input", () => filterRows(searchInput));
    ordersSearchInput?.addEventListener("input", () => {
        window.clearTimeout(orderSearchTimer);
        ordersSearchActive = Boolean(ordersSearchInput.value.trim());
        orderSearchTimer = window.setTimeout(() => loadOrders(1), 300);
    });
    ordersStatusFilter?.addEventListener("change", () => loadOrders(1));
    categorySearchInput?.addEventListener("input", () => {
        window.clearTimeout(categorySearchTimer);
        ++categoryRequestId;
        const keyword = categorySearchInput.value.trim();
        if (!keyword) {
            loadCategories();
            return;
        }

        categorySearchTimer = window.setTimeout(() => searchCategories(keyword), 300);
    });

    if (adminPage.dataset.ordersEndpoint) {
        loadOrders();
    }

    async function searchCategories(keyword) {
        const requestId = ++categoryRequestId;
        const token = localStorage.getItem("authToken");
        if (!token) {
            showCategoriesError("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        const tbody = document.querySelector("[data-category-rows]");
        if (tbody) {
            tbody.replaceChildren();
            addCategoryMessageRow(tbody, "Đang tìm danh mục...");
        }

        try {
            const searchUrl = `${categoriesPage.dataset.categoriesEndpoint}/Search?keyword=${encodeURIComponent(keyword)}`;
            const response = await fetch(searchUrl, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store"
            });
            const responseText = await response.text();
            let result;

            try {
                result = responseText ? JSON.parse(responseText) : [];
            } catch {
                throw new Error("Categories API trả về dữ liệu JSON không hợp lệ.");
            }

            if (requestId !== categoryRequestId) {
                return;
            }

            if (!response.ok) {
                throw new Error(result?.message || result?.title || "Không thể tìm danh mục.");
            }

            if (!Array.isArray(result)) {
                throw new Error("Categories API không trả về danh sách danh mục hợp lệ.");
            }

            renderCategories(result);
        } catch (error) {
            if (requestId === categoryRequestId) {
                showCategoriesError(error.message || "Không thể tìm danh mục. Vui lòng thử lại.");
            }
        }
    }

    if (categoriesPage) {
        loadCategories();
    }

    async function loadCategories() {
        const requestId = ++categoryRequestId;
        const token = localStorage.getItem("authToken");
        if (!token) {
            showCategoriesError("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        try {
            const response = await fetch(categoriesPage.dataset.categoriesEndpoint, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store"
            });
            const responseText = await response.text();
            let result;

            try {
                result = responseText ? JSON.parse(responseText) : [];
            } catch {
                throw new Error("Categories API trả về dữ liệu JSON không hợp lệ.");
            }

            if (requestId !== categoryRequestId) {
                return;
            }

            if (!response.ok) {
                throw new Error(result?.message || result?.title || "Không thể tải danh mục từ Categories API.");
            }

            if (!Array.isArray(result)) {
                throw new Error("Categories API không trả về danh sách danh mục hợp lệ.");
            }

            renderCategories(result);
        } catch (error) {
            if (requestId === categoryRequestId) {
                showCategoriesError(error.message || "Không thể tải danh mục. Vui lòng thử lại.");
            }
        }
    }

    function renderCategories(categories) {
        const tbody = document.querySelector("[data-category-rows]");
        if (!tbody) {
            return;
        }

        tbody.replaceChildren();
        categoriesById.clear();
        categories.forEach((category) => {
            categoriesById.set(String(category.categoryId ?? ""), category);
        });

        if (categories.length === 0) {
            addCategoryMessageRow(tbody, "Chưa có danh mục nào.");
        } else {
            categories.forEach((category) => {
                const row = document.createElement("tr");
                row.dataset.categoryRow = "";

                const idCell = document.createElement("td");
                idCell.className = "admin-category-code";
                idCell.textContent = String(category.categoryId ?? "—");
                row.append(idCell);

                const nameCell = document.createElement("td");
                const name = document.createElement("strong");
                name.className = "admin-category-name__text";
                name.textContent = String(category.categoryName ?? "—");
                nameCell.append(name);
                row.append(nameCell);

                const imageCell = document.createElement("td");
                const imageUrl = getCategoryImageUrl(category.imageUrl);
                if (imageUrl) {
                    const image = document.createElement("img");
                    image.className = "admin-category-image";
                    image.alt = `Ảnh ${name.textContent}`;
                    image.loading = "lazy";
                    image.addEventListener("error", () => {
                        const fallback = document.createElement("span");
                        fallback.className = "admin-category-no-image";
                        fallback.textContent = "Không tải được";
                        image.replaceWith(fallback);
                    }, { once: true });
                    image.src = imageUrl;
                    imageCell.append(image);
                } else {
                    const fallback = document.createElement("span");
                    fallback.className = "admin-category-no-image";
                    fallback.textContent = "Không có ảnh";
                    imageCell.append(fallback);
                }

                row.append(imageCell);

                const actionCell = document.createElement("td");
                const actions = document.createElement("div");
                actions.className = "admin-product-actions";
                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.className = "admin-product-action admin-product-action--edit";
                editButton.dataset.categoryEdit = String(category.categoryId ?? "");
                editButton.setAttribute("aria-label", `Chỉnh sửa danh mục ${name.textContent}`);
                editButton.title = `Chỉnh sửa ${name.textContent}`;
                editButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>';
                actions.append(editButton);

                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "admin-product-action admin-product-action--delete";
                deleteButton.dataset.categoryDelete = String(category.categoryId ?? "");
                deleteButton.setAttribute("aria-label", `Xóa danh mục ${name.textContent}`);
                deleteButton.title = `Xóa ${name.textContent}`;
                deleteButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>';
                actions.append(deleteButton);
                actionCell.append(actions);
                row.append(actionCell);
                tbody.append(row);
            });
        }

        const imageCount = categories.filter((category) => getCategoryImageUrl(category.imageUrl)).length;
        document.querySelectorAll("[data-categories-total]").forEach((element) => {
            element.textContent = categories.length.toLocaleString("vi-VN");
        });
        document.querySelectorAll("[data-categories-with-image]").forEach((element) => {
            element.textContent = imageCount.toLocaleString("vi-VN");
        });
        document.querySelectorAll("[data-categories-without-image]").forEach((element) => {
            element.textContent = (categories.length - imageCount).toLocaleString("vi-VN");
        });
        updateCategoriesSummary();
    }

    function getCategoryImageUrl(value) {
        if (typeof value !== "string" || !value.trim()) {
            return null;
        }

        try {
            const imageUrl = new URL(value, window.location.origin);
            return ["http:", "https:"].includes(imageUrl.protocol) ? imageUrl.href : null;
        } catch {
            return null;
        }
    }

    function updateCategoriesSummary() {
        const rows = [...document.querySelectorAll("[data-category-row]")];
        const visibleCount = rows.filter((row) => !row.hidden).length;
        const summary = document.querySelector("[data-categories-summary]");
        if (summary) {
            summary.textContent = `Đang hiển thị ${visibleCount.toLocaleString("vi-VN")} trên tổng số ${rows.length.toLocaleString("vi-VN")} danh mục`;
        }
    }

    function addCategoryMessageRow(tbody, message) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.className = "admin-table-message";
        cell.colSpan = 4;
        cell.textContent = message;
        row.append(cell);
        tbody.append(row);
    }

    function showCategoriesError(message) {
        const tbody = document.querySelector("[data-category-rows]");
        if (tbody) {
            tbody.replaceChildren();
            addCategoryMessageRow(tbody, message);
        }
        document.querySelectorAll("[data-categories-total], [data-categories-with-image], [data-categories-without-image]").forEach((element) => {
            element.textContent = "—";
        });
        const summary = document.querySelector("[data-categories-summary]");
        if (summary) {
            summary.textContent = message;
        }
    }

    async function loadOrders(page = 1) {
        const requestId = ++ordersRequestId;
        const requestedPage = Math.max(1, Number(page) || 1);
        const token = localStorage.getItem("authToken");
        if (!token) {
            showOrdersError("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        document.querySelectorAll("[data-order-rows]").forEach((tbody) => {
            tbody.replaceChildren();
            addMessageRow(tbody, "Đang tải đơn hàng...");
        });

        try {
            const ordersApiUrl = adminPage.dataset.ordersEndpoint || "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net/api/orders";
            const keyword = ordersSearchActive ? ordersSearchInput?.value.trim() || "" : "";
            const endpoint = new URL(`${ordersApiUrl.replace(/\/+$/, "")}/${keyword ? "search" : "management"}`);
            if (keyword) {
                endpoint.searchParams.set("keyword", keyword);
                endpoint.searchParams.set("page", String(requestedPage));
            } else {
                endpoint.searchParams.set("page", String(requestedPage));
                endpoint.searchParams.set("pageSize", String(ordersPageSize));
                const selectedStatus = ordersStatusFilter?.value;
                if (selectedStatus) {
                    endpoint.searchParams.set("status", selectedStatus);
                }
            }
            const response = await fetch(endpoint, {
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

            if (requestId !== ordersRequestId) {
                return;
            }

            if (!response.ok) {
                const error = new Error(result?.message || result?.title || "Không thể tải đơn hàng từ Orders API.");
                error.status = response.status;
                throw error;
            }

            if (!result || !Array.isArray(result.orders)) {
                throw new Error("Orders API không trả về danh sách đơn hàng hợp lệ.");
            }

            if (result.orders.length === 0) {
                renderOrders([]);
                ordersPageSize = Number(result.pageSize) || ordersPageSize;
                updateOrdersSummary(result, requestedPage);
                return;
            }

            renderOrders(result.orders);
            currentOrdersPage = Number(result.page) || requestedPage;
            ordersPageSize = Number(result.pageSize) || ordersPageSize;
            const totalCount = Number.isFinite(Number(result.totalCount)) ? Number(result.totalCount) : result.orders.length;
            const totalPages = Number(result.totalPages) || 1;
            document.querySelectorAll("[data-orders-total], [data-total-orders]").forEach((element) => {
                element.textContent = totalCount.toLocaleString("vi-VN");
            });
            document.querySelectorAll("[data-loaded-orders]").forEach((element) => {
                element.textContent = `${result.orders.length.toLocaleString("vi-VN")} bản ghi được tải`;
            });
            document.querySelectorAll("[data-orders-summary]").forEach((element) => {
                element.textContent = `Đang hiển thị ${result.orders.length.toLocaleString("vi-VN")} / ${totalCount.toLocaleString("vi-VN")} đơn hàng.`;
            });
            updateOrdersPagination(currentOrdersPage, totalPages);
        } catch (error) {
            if (requestId !== ordersRequestId) {
                return;
            }
            if (error.status === 401) {
                showOrdersError("Orders API trả về 401 Unauthorized: phiên đăng nhập đã hết hạn hoặc token không hợp lệ. Vui lòng đăng nhập lại.");
                return;
            }

            if (error.status === 403) {
                showOrdersError("Orders API trả về 403 Forbidden: tài khoản hiện tại không có quyền quản lý đơn hàng. Hãy dùng tài khoản được cấp quyền hoặc kiểm tra policy/role tại API.");
                return;
            }

            showOrdersError(error.message || "Không thể tải đơn hàng. Vui lòng thử lại.");
        }
    }

    function updateOrdersSummary(result, page) {
        const totalCount = Number(result.totalCount) || 0;
        const totalPages = Number(result.totalPages) || 1;
        currentOrdersPage = Number(result.page) || page;
        document.querySelectorAll("[data-orders-total], [data-total-orders]").forEach((element) => {
            element.textContent = totalCount.toLocaleString("vi-VN");
        });
        document.querySelectorAll("[data-loaded-orders]").forEach((element) => {
            element.textContent = "0 bản ghi được tải";
        });
        document.querySelectorAll("[data-orders-summary]").forEach((element) => {
            element.textContent = `Không có đơn hàng ở trang ${currentOrdersPage}.`;
        });
        updateOrdersPagination(currentOrdersPage, totalPages);
    }

    function updateOrdersPagination(page, totalPages) {
        const previousButton = document.querySelector('[data-orders-page="previous"]');
        const nextButton = document.querySelector('[data-orders-page="next"]');
        if (previousButton) {
            previousButton.disabled = page <= 1;
        }
        if (nextButton) {
            nextButton.disabled = page >= totalPages;
        }
        document.querySelectorAll("[data-orders-page-label]").forEach((element) => {
            element.textContent = `Trang ${page} / ${Math.max(totalPages, 1)}`;
        });
    }

    function renderOrders(orders) {
        orderDetailsById.clear();
        orders.forEach((order) => orderDetailsById.set(String(order.orderId ?? ""), order));

        document.querySelectorAll("[data-order-rows]").forEach((tbody) => {
            tbody.replaceChildren();
            if (orders.length === 0) {
                addMessageRow(tbody, "Chưa có đơn hàng nào.");
                return;
            }

            orders.forEach((order) => {
                const row = document.createElement("tr");
                row.dataset.orderId = String(order.orderId ?? "");
                row.dataset.orderStatus = String(order.orderStatus ?? "").trim();

                const orderIdCell = document.createElement("td");
                orderIdCell.className = "admin-order-id";
                orderIdCell.textContent = `#${order.orderId ?? "—"}`;
                row.append(orderIdCell);

                const customerCell = document.createElement("td");
                customerCell.className = "admin-order-customer";
                appendText(customerCell, "strong", order.customerFullName || "—");
                const customerGender = String(order.customerGender ?? "").trim();
                const genderLabel = customerGender.toLowerCase() === "male"
                    ? "Nam"
                    : customerGender.toLowerCase() === "female"
                        ? "Nữ"
                        : customerGender || "—";
                appendText(customerCell, "small", `Giới tính: ${genderLabel}`);
                row.append(customerCell);

                const phoneCell = document.createElement("td");
                phoneCell.className = "admin-order-phone";
                phoneCell.textContent = order.customerPhone || "—";
                row.append(phoneCell);

                const deliveryCell = document.createElement("td");
                deliveryCell.className = "admin-order-delivery";
                appendText(deliveryCell, "strong", `Ngày giao: ${formatDate(order.deliveryDate)}`);
                appendText(deliveryCell, "small", `Thời gian: ${order.deliveryTimeSlot || "—"}`);
                row.append(deliveryCell);

                const paymentStatusCell = document.createElement("td");
                const paymentStatus = order.paymentStatus ?? "Chưa thanh toán";
                const paymentStatusBadge = appendText(paymentStatusCell, "span", paymentStatus);
                paymentStatusBadge.className = "admin-order-payment-status";
                if (paymentStatus === "Đã thanh toán") {
                    paymentStatusBadge.classList.add("admin-order-payment-status--paid");
                } else if (paymentStatus === "Chưa thanh toán") {
                    paymentStatusBadge.classList.add("admin-order-payment-status--unpaid");
                }
                row.append(paymentStatusCell);

                const amountDue = order.amountDue == null || order.amountDue === "" ? null : Number(order.amountDue);
                const paidAmount = order.paidAmount == null || order.paidAmount === "" ? null : Number(order.paidAmount);
                const outstandingAmount = Number.isFinite(amountDue) && Number.isFinite(paidAmount)
                    ? amountDue - paidAmount
                    : null;

                const amountDueCell = document.createElement("td");
                amountDueCell.className = "admin-order-money";
                amountDueCell.textContent = formatCurrency(amountDue);
                row.append(amountDueCell);

                const paidAmountCell = document.createElement("td");
                paidAmountCell.className = "admin-order-money";
                paidAmountCell.textContent = formatCurrency(paidAmount);
                row.append(paidAmountCell);

                const outstandingAmountCell = document.createElement("td");
                outstandingAmountCell.className = "admin-order-money admin-order-money--outstanding";
                outstandingAmountCell.textContent = formatCurrency(outstandingAmount);
                row.append(outstandingAmountCell);

                const orderStatusCell = document.createElement("td");
                const orderStatus = appendText(orderStatusCell, "span", order.orderStatus || "—");
                orderStatus.className = "admin-order-status";
                row.append(orderStatusCell);

                const functionCell = document.createElement("td");
                const functionSelect = document.createElement("select");
                const currentOrderStatus = String(order.orderStatus ?? "");
                functionSelect.className = "admin-order-function-select";
                functionSelect.setAttribute("aria-label", `Chức năng đơn hàng ${order.orderId ?? ""}`);

                if (!currentOrderStatus) {
                    const placeholderOption = document.createElement("option");
                    placeholderOption.value = "";
                    placeholderOption.textContent = "Chọn trạng thái";
                    placeholderOption.selected = true;
                    functionSelect.append(placeholderOption);
                } else if (!orderFunctionOptions.some((option) => option.value === currentOrderStatus)) {
                    const currentOption = document.createElement("option");
                    currentOption.value = currentOrderStatus;
                    currentOption.textContent = currentOrderStatus;
                    currentOption.selected = true;
                    functionSelect.append(currentOption);
                }

                orderFunctionOptions.forEach((statusOption) => {
                    const option = document.createElement("option");
                    option.value = statusOption.value;
                    option.textContent = statusOption.label;
                    option.selected = statusOption.value === currentOrderStatus;
                    functionSelect.append(option);
                });

                const selectedOption = [...functionSelect.options].find((option) => option.value === currentOrderStatus);
                if (selectedOption) {
                    selectedOption.selected = true;
                    selectedOption.setAttribute("selected", "");
                }

                functionCell.append(functionSelect);
                row.append(functionCell);

                const viewCell = document.createElement("td");
                viewCell.className = "admin-order-view-cell";
                const eyeIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                eyeIcon.setAttribute("viewBox", "0 0 24 24");
                eyeIcon.setAttribute("width", "20");
                eyeIcon.setAttribute("height", "20");
                eyeIcon.setAttribute("fill", "none");
                eyeIcon.setAttribute("stroke", "currentColor");
                eyeIcon.setAttribute("stroke-width", "1.8");
                eyeIcon.setAttribute("stroke-linecap", "round");
                eyeIcon.setAttribute("stroke-linejoin", "round");
                eyeIcon.setAttribute("aria-hidden", "true");
                const eyePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
                eyePath.setAttribute("d", "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z");
                const eyePupil = document.createElementNS("http://www.w3.org/2000/svg", "circle");
                eyePupil.setAttribute("cx", "12");
                eyePupil.setAttribute("cy", "12");
                eyePupil.setAttribute("r", "3");
                eyeIcon.append(eyePath, eyePupil);
                const viewButton = document.createElement("button");
                viewButton.type = "button";
                viewButton.className = "admin-order-view-button";
                viewButton.dataset.orderView = String(order.orderId ?? "");
                viewButton.setAttribute("aria-label", `Xem chi tiết đơn hàng ${order.orderId ?? ""}`);
                viewButton.append(eyeIcon);
                viewCell.append(viewButton);
                row.append(viewCell);

                tbody.append(row);
            });
        });

        searchInput?.dispatchEvent(new Event("input"));
    }

    function showOrderDetails(order) {
        document.querySelector("[data-order-details-id]").textContent = order.orderId ?? "—";
        document.querySelector("[data-order-details-delivery-date]").textContent = formatDate(order.deliveryDate);
        document.querySelector("[data-order-details-delivery-time]").textContent = order.deliveryTimeSlot || "—";
        document.querySelector("[data-order-details-address]").textContent = order.shippingAddress || "—";

        const productsList = document.querySelector("[data-order-details-products]");
        productsList.replaceChildren();
        const products = Array.isArray(order.products) ? order.products : [];
        if (products.length === 0) {
            const emptyMessage = appendText(productsList, "p", "Đơn hàng chưa có sản phẩm.");
            emptyMessage.className = "admin-order-details-products__empty";
        } else {
            products.forEach((product) => {
                const productCard = document.createElement("article");
                productCard.className = "admin-order-details-product";
                appendText(productCard, "h4", product.productName || "Sản phẩm");

                const productDetails = document.createElement("dl");
                productDetails.className = "admin-order-details-product__details";
                const addProductDetail = (label, value) => {
                    const detail = document.createElement("div");
                    appendText(detail, "dt", label);
                    appendText(detail, "dd", value);
                    productDetails.append(detail);
                };

                const quantity = product.quantity == null || product.quantity === "" ? null : Number(product.quantity);
                const unitPrice = product.unitPrice == null || product.unitPrice === "" ? null : Number(product.unitPrice);
                const itemTotal = product.itemTotal ?? (
                    Number.isFinite(quantity) && Number.isFinite(unitPrice)
                        ? quantity * unitPrice
                        : null
                );

                addProductDetail("Số lượng", Number.isFinite(quantity) ? quantity.toLocaleString("vi-VN") : "—");
                addProductDetail("Đơn giá", formatCurrency(product.unitPrice));
                addProductDetail("Thành tiền", formatCurrency(itemTotal));
                productCard.append(productDetails);
                productsList.append(productCard);
            });
        }

        orderDetailsDialog?.showModal();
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

    function formatCurrency(value) {
        if (value == null || value === "") {
            return "—";
        }
        const amount = Number(value);
        return Number.isFinite(amount)
            ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount)
            : "—";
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
        cell.colSpan = tbody.closest("table")?.querySelectorAll("thead th").length || 10;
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
        document.querySelectorAll("[data-total-orders]").forEach((element) => {
            element.textContent = "—";
        });
        updateOrdersPagination(1, 1);
        const previousButton = document.querySelector('[data-orders-page="previous"]');
        const nextButton = document.querySelector('[data-orders-page="next"]');
        if (previousButton) previousButton.disabled = true;
        if (nextButton) nextButton.disabled = true;
    }
})();

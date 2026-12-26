(() => {
    const adminPage = document.querySelector("[data-admin-page]");
    const productsPage = document.querySelector("[data-products-endpoint]");
    if (!adminPage || adminPage.hidden || !productsPage) {
        return;
    }

    const tbody = document.querySelector("[data-product-rows]");
    const searchInput = productsPage.querySelector("[data-products-search]");
    const addProductButton = document.querySelector("[data-product-add]");
    const productDrawer = document.querySelector("#product-create-drawer");
    const productDrawerOverlay = document.querySelector("[data-product-drawer-overlay]");
    const productForm = document.querySelector("[data-product-form]");
    const productFormMessage = document.querySelector("[data-product-form-message]");
    const productCategorySelect = document.querySelector("[data-product-category]");
    const productSubmitButton = document.querySelector("[data-product-submit]");
    const productDeleteConfirmation = document.querySelector("#product-delete-confirmation");
    const productDeleteOverlay = document.querySelector("[data-product-delete-overlay]");
    const productDeletePrompt = document.querySelector("[data-product-delete-prompt]");
    const productDeleteMessage = document.querySelector("[data-product-delete-message]");
    const productDeleteYesButton = document.querySelector("[data-product-delete-yes]");
    const productDeleteNoButton = document.querySelector("[data-product-delete-no]");
    let requestId = 0;
    let currentPage = 1;
    let pageSummary = "";
    let categoriesLoaded = false;
    let categoriesLoadPromise = null;
    let deletingProduct = null;
    let searchTimer = null;
    let searchRequestId = 0;

    productsPage.addEventListener("click", (event) => {
        const button = event.target.closest("[data-products-page]");
        if (button) {
            if (button.disabled) {
                return;
            }

            const nextPage = button.dataset.productsPage === "next"
                ? currentPage + 1
                : currentPage - 1;
            loadProducts(nextPage);
            return;
        }

        const deleteButton = event.target.closest("[data-product-delete]");
        if (deleteButton?.dataset.productDelete) {
            openProductDeleteConfirmation(deleteButton.dataset.productDelete, deleteButton.dataset.productName, deleteButton);
        }
    });
    searchInput?.addEventListener("input", handleProductSearch);
    addProductButton?.addEventListener("click", openProductDrawer);
    document.addEventListener("products:updated", () => {
        const keyword = searchInput?.value.trim() || "";
        if (keyword) {
            searchProducts(keyword);
        } else {
            loadProducts(currentPage);
        }
    });
    productDeleteOverlay?.addEventListener("click", closeProductDeleteConfirmation);
    productDeleteNoButton?.addEventListener("click", closeProductDeleteConfirmation);
    productDeleteYesButton?.addEventListener("click", deleteSelectedProduct);
    productDrawerOverlay?.addEventListener("click", closeProductDrawer);
    productDrawer?.querySelectorAll("[data-product-create-close]").forEach((button) => {
        button.addEventListener("click", closeProductDrawer);
    });
    productForm?.addEventListener("submit", submitNewProduct);
    productDrawer?.addEventListener("keydown", trapProductDrawerFocus);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && productDrawer && !productDrawer.hidden) {
            closeProductDrawer();
        }
    });

    loadProducts(1);

    function handleProductSearch() {
        window.clearTimeout(searchTimer);
        const keyword = searchInput?.value.trim() || "";
        if (!keyword) {
            searchRequestId++;
            setSearchMode(false);
            loadProducts(1);
            return;
        }

        setSearchMode(true);
        searchTimer = window.setTimeout(() => searchProducts(keyword), 350);
    }

    async function searchProducts(keyword) {
        const thisSearchRequestId = ++searchRequestId;
        const token = localStorage.getItem("authToken");
        if (!token) {
            showError("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        tbody?.replaceChildren();
        addMessageRow("Đang tìm kiếm sản phẩm...");
        try {
            const endpoint = `/Admin/ProductsSearch?name=${encodeURIComponent(keyword)}&limit=20`;
            const response = await fetch(endpoint, {
                method: "GET",
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store"
            });
            const responseText = await response.text();
            let result;
            try {
                result = responseText ? JSON.parse(responseText) : [];
            } catch {
                throw new Error("Products API trả về dữ liệu JSON không hợp lệ.");
            }

            if (thisSearchRequestId !== searchRequestId) {
                return;
            }
            if (!response.ok) {
                throw new Error(result?.message || result?.title || "Không thể tìm kiếm sản phẩm.");
            }
            if (!Array.isArray(result)) {
                throw new Error("Products API không trả về danh sách sản phẩm hợp lệ.");
            }

            renderProducts(result);
            setText("[data-products-total], [data-products-page-count], [data-products-low-stock]", result.length.toLocaleString("vi-VN"));
            setText("[data-products-summary]", result.length
                ? `Tìm thấy ${result.length.toLocaleString("vi-VN")} sản phẩm`
                : "Không tìm thấy sản phẩm");
            setText("[data-products-page-label]", "Tìm kiếm");
        } catch (error) {
            if (thisSearchRequestId === searchRequestId) {
                showError(error.message || "Không thể tìm kiếm sản phẩm.");
            }
        }
    }

    function setSearchMode(isSearching) {
        const previousButton = productsPage.querySelector('[data-products-page="previous"]');
        const nextButton = productsPage.querySelector('[data-products-page="next"]');
        if (previousButton) {
            previousButton.disabled = isSearching;
        }
        if (nextButton) {
            nextButton.disabled = isSearching;
        }
    }

    function openProductDeleteConfirmation(productId, productName, trigger) {
        if (!productDeleteConfirmation || !productDeleteOverlay) {
            return;
        }

        deletingProduct = { productId, trigger };
        productDeletePrompt.textContent = `Bạn có chắc muốn xóa sản phẩm "${productName || "này"}" không?`;
        productDeleteMessage.hidden = true;
        productDeleteYesButton.disabled = false;
        productDeleteYesButton.textContent = "Đồng ý";
        productDeleteConfirmation.hidden = false;
        productDeleteOverlay.hidden = false;
        document.body.classList.add("admin-category-drawer-open");
        window.requestAnimationFrame(() => {
            productDeleteConfirmation.classList.add("is-open");
            productDeleteOverlay.classList.add("is-open");
            productDeleteConfirmation.setAttribute("aria-hidden", "false");
            productDeleteYesButton.focus();
        });
    }

    function closeProductDeleteConfirmation() {
        if (!productDeleteConfirmation || productDeleteConfirmation.hidden) {
            return;
        }

        productDeleteConfirmation.classList.remove("is-open");
        productDeleteOverlay.classList.remove("is-open");
        productDeleteConfirmation.setAttribute("aria-hidden", "true");
        window.setTimeout(() => {
            if (productDeleteConfirmation.classList.contains("is-open")) {
                return;
            }

            productDeleteConfirmation.hidden = true;
            productDeleteOverlay.hidden = true;
            if (productDrawer?.hidden) {
                document.body.classList.remove("admin-category-drawer-open");
            }
            deletingProduct?.trigger?.focus();
            deletingProduct = null;
        }, 250);
    }

    async function deleteSelectedProduct() {
        if (!deletingProduct || productDeleteYesButton.disabled) {
            return;
        }

        const token = localStorage.getItem("authToken");
        if (!token) {
            showProductDeleteMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        productDeleteYesButton.disabled = true;
        productDeleteYesButton.textContent = "Đang xóa...";
        productDeleteMessage.hidden = true;
        try {
            const response = await fetch(`${productsPage.dataset.productsEndpoint}/${encodeURIComponent(deletingProduct.productId)}`, {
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
                throw new Error(result.message || result.title || "Không thể xóa sản phẩm.");
            }

            showProductDeleteMessage(result.message || "Xóa sản phẩm thành công", true);
            await loadProducts(currentPage);
            window.setTimeout(closeProductDeleteConfirmation, 900);
        } catch (error) {
            showProductDeleteMessage(error.message || "Không thể xóa sản phẩm. Vui lòng thử lại.");
            productDeleteYesButton.disabled = false;
            productDeleteYesButton.textContent = "Đồng ý";
        }
    }

    function showProductDeleteMessage(text, isSuccess = false) {
        productDeleteMessage.textContent = text;
        productDeleteMessage.classList.toggle("is-success", isSuccess);
        productDeleteMessage.classList.toggle("is-error", !isSuccess);
        productDeleteMessage.hidden = false;
    }

    function openProductDrawer() {
        if (!productDrawer || !productDrawerOverlay) {
            return;
        }

        productForm?.reset();
        hideProductFormMessage();
        if (productSubmitButton) {
            productSubmitButton.disabled = false;
            productSubmitButton.textContent = "Lưu sản phẩm";
        }

        productDrawer.hidden = false;
        productDrawerOverlay.hidden = false;
        document.body.classList.add("admin-category-drawer-open");
        requestAnimationFrame(() => {
            productDrawer.classList.add("is-open");
            productDrawerOverlay.classList.add("is-open");
            productDrawer.setAttribute("aria-hidden", "false");
            addProductButton?.setAttribute("aria-expanded", "true");
            productCategorySelect?.focus();
        });

        loadProductCategories();
    }

    function closeProductDrawer() {
        if (!productDrawer || productDrawer.hidden) {
            return;
        }

        productDrawer.classList.remove("is-open");
        productDrawerOverlay?.classList.remove("is-open");
        productDrawer.setAttribute("aria-hidden", "true");
        addProductButton?.setAttribute("aria-expanded", "false");
        window.setTimeout(() => {
            if (productDrawer.classList.contains("is-open")) {
                return;
            }
            productDrawer.hidden = true;
            if (productDrawerOverlay) {
                productDrawerOverlay.hidden = true;
            }
            if (!document.querySelector(".admin-category-drawer:not([hidden])")) {
                document.body.classList.remove("admin-category-drawer-open");
            }
            addProductButton?.focus();
        }, 250);
    }

    async function loadProductCategories() {
        if (!productCategorySelect || categoriesLoaded) {
            return;
        }
        if (categoriesLoadPromise) {
            await categoriesLoadPromise;
            return;
        }

        categoriesLoadPromise = (async () => {
            const token = localStorage.getItem("authToken");
            productCategorySelect.replaceChildren(new Option("Đang tải danh mục...", ""));
            productCategorySelect.disabled = true;
            if (!token) {
                setProductFormMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
                return;
            }

            try {
                const response = await fetch("/Admin/CategoriesData", {
                    method: "GET",
                    headers: { Authorization: `Bearer ${token}` },
                    cache: "no-store"
                });
                const responseText = await response.text();
                let categories;
                try {
                    categories = responseText ? JSON.parse(responseText) : [];
                } catch {
                    throw new Error("Categories API trả về dữ liệu JSON không hợp lệ.");
                }

                if (!response.ok) {
                    throw new Error(categories?.message || categories?.title || "Không thể tải danh mục.");
                }
                if (!Array.isArray(categories)) {
                    throw new Error("Categories API không trả về danh sách danh mục hợp lệ.");
                }

                const availableCategories = categories.filter((category) => category.categoryId != null);
                productCategorySelect.replaceChildren(new Option("Chọn danh mục", ""));
                availableCategories.forEach((category) => {
                    productCategorySelect.add(new Option(
                        String(category.categoryName || `Danh mục ${category.categoryId}`),
                        String(category.categoryId)
                    ));
                });

                if (availableCategories.length === 0) {
                    productCategorySelect.replaceChildren(new Option("Chưa có danh mục", ""));
                    setProductFormMessage("Hãy tạo danh mục trước khi thêm sản phẩm.");
                } else {
                    hideProductFormMessage();
                    categoriesLoaded = true;
                }
            } catch (error) {
                productCategorySelect.replaceChildren(new Option("Không tải được danh mục", ""));
                setProductFormMessage(error.message || "Không thể tải danh mục.");
            } finally {
                productCategorySelect.disabled = !categoriesLoaded;
            }
        })();

        await categoriesLoadPromise;
        categoriesLoadPromise = null;
    }

    async function submitNewProduct(event) {
        event.preventDefault();
        if (!productForm || !productSubmitButton) {
            return;
        }

        if (!productCategorySelect?.value) {
            setProductFormMessage("Vui lòng chọn danh mục sản phẩm.");
            productCategorySelect?.focus();
            return;
        }

        const token = localStorage.getItem("authToken");
        if (!token) {
            setProductFormMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        productSubmitButton.disabled = true;
        productSubmitButton.textContent = "Đang lưu...";
        setProductFormMessage("Đang tạo sản phẩm...", false, true);

        try {
            const formData = new FormData(productForm);
            const hotCheckbox = productForm.querySelector('[name="Hot"]');
            if (hotCheckbox) {
                formData.set("Hot", hotCheckbox.checked ? "true" : "false");
            }

            const response = await fetch(productsPage.dataset.productsEndpoint, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });
            const responseText = await response.text();
            let result = {};
            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch {
                    throw new Error("Products API trả về dữ liệu JSON không hợp lệ.");
                }
            }

            if (!response.ok) {
                const validationErrors = result?.errors && typeof result.errors === "object"
                    ? Object.values(result.errors).flat().join(" ")
                    : "";
                throw new Error(result?.message || result?.detail || result?.title || validationErrors || "Không thể tạo sản phẩm.");
            }

            productForm.reset();
            hideProductFormMessage();
            closeProductDrawer();
            await loadProducts(1);
        } catch (error) {
            setProductFormMessage(error.message || "Không thể tạo sản phẩm. Vui lòng thử lại.");
        } finally {
            productSubmitButton.disabled = false;
            productSubmitButton.textContent = "Lưu sản phẩm";
        }
    }

    function setProductFormMessage(message, isError = true, isNotice = false) {
        if (!productFormMessage) {
            return;
        }
        productFormMessage.textContent = message;
        productFormMessage.classList.toggle("is-error", isError && !isNotice);
        productFormMessage.classList.toggle("is-success", !isError && !isNotice);
        productFormMessage.classList.toggle("is-notice", isNotice);
        productFormMessage.hidden = false;
    }

    function hideProductFormMessage() {
        if (productFormMessage) {
            productFormMessage.hidden = true;
            productFormMessage.textContent = "";
        }
    }

    function trapProductDrawerFocus(event) {
        if (event.key !== "Tab" || !productDrawer) {
            return;
        }
        const focusable = [...productDrawer.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)")];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    }

    async function loadProducts(page) {
        const thisRequestId = ++requestId;
        const requestedPage = Math.max(1, Number(page) || 1);
        currentPage = requestedPage;
        const token = localStorage.getItem("authToken");
        if (!token) {
            showError("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        if (tbody) {
            tbody.replaceChildren();
            addMessageRow("Đang tải sản phẩm...");
        }

        try {
            const endpoint = `${productsPage.dataset.productsEndpoint}?page=${requestedPage}`;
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
                throw new Error("Products API trả về dữ liệu JSON không hợp lệ.");
            }

            if (thisRequestId !== requestId) {
                return;
            }
            if (!response.ok) {
                throw new Error(result?.message || result?.title || "Không thể tải sản phẩm từ Products API.");
            }
            if (!result || !Array.isArray(result.items)) {
                throw new Error("Products API không trả về danh sách sản phẩm hợp lệ.");
            }

            renderProducts(result.items);
            const totalCount = validNumber(result.totalCount) ?? result.items.length;
            const totalPages = validNumber(result.totalPages) ?? 0;
            const responsePage = validNumber(result.page) ?? requestedPage;
            const lowStockCount = result.items.filter((product) => {
                const quantity = validNumber(product.stockQuantity);
                return quantity !== null && quantity > 0 && quantity <= 5;
            }).length;
            currentPage = responsePage;

            setText("[data-products-total]", totalCount.toLocaleString("vi-VN"));
            setText("[data-products-page-count]", result.items.length.toLocaleString("vi-VN"));
            setText("[data-products-low-stock]", lowStockCount.toLocaleString("vi-VN"));
            pageSummary = `Đang hiển thị ${result.items.length.toLocaleString("vi-VN")} sản phẩm trang ${responsePage} / ${totalPages} · Tổng ${totalCount.toLocaleString("vi-VN")} sản phẩm`;
            setText("[data-products-page-label]", `Trang ${responsePage} / ${Math.max(totalPages, 1)}`);

            const previousButton = productsPage.querySelector('[data-products-page="previous"]');
            const nextButton = productsPage.querySelector('[data-products-page="next"]');
            if (previousButton) {
                previousButton.disabled = responsePage <= 1;
            }
            if (nextButton) {
                nextButton.disabled = totalPages === 0 || responsePage >= totalPages;
            }
        } catch (error) {
            if (thisRequestId === requestId) {
                showError(error.message || "Không thể tải sản phẩm. Vui lòng thử lại.");
            }
        }
    }

    function renderProducts(products) {
        if (!tbody) {
            return;
        }

        tbody.replaceChildren();
        if (products.length === 0) {
            addMessageRow("Không có sản phẩm trong trang này.");
            return;
        }

        products.forEach((product) => {
            const row = document.createElement("tr");
            row.dataset.productRow = "";

            const productCell = document.createElement("td");
            const productContent = document.createElement("span");
            productContent.className = "admin-product-cell";
            const thumbnail = document.createElement("span");
            thumbnail.className = "admin-product-thumb";
            const imageUrl = getImageUrl(product.imageUrl);
            if (imageUrl) {
                const image = document.createElement("img");
                image.src = imageUrl;
                image.alt = String(product.productName ?? "");
                image.loading = "lazy";
                image.addEventListener("error", () => {
                    thumbnail.textContent = "▱";
                }, { once: true });
                thumbnail.append(image);
            } else {
                thumbnail.textContent = "▱";
            }

            const productDetails = document.createElement("span");
            appendText(productDetails, "strong", product.productName || "—");
            appendText(productDetails, "small", product.description || "—");
            const materials = [product.upholsteryMaterial, product.color, product.baseMaterial]
                .filter((value) => typeof value === "string" && value.trim());
            if (materials.length) {
                appendText(productDetails, "small", materials.join(" · "));
            }
            const dimensions = product.dimensions;
            if (dimensions && typeof dimensions === "object") {
                const dimensionParts = [
                    dimensions.lengthCm != null ? `Dài ${dimensions.lengthCm}` : null,
                    dimensions.widthCm != null ? `Rộng ${dimensions.widthCm}` : null,
                    dimensions.heightCm != null ? `Cao ${dimensions.heightCm} cm` : null,
                    dimensions.weightKg != null ? `Nặng ${dimensions.weightKg} kg` : null
                ].filter(Boolean);
                if (dimensionParts.length) {
                    appendText(productDetails, "small", dimensionParts.join(" × "));
                }
            }
            productContent.append(thumbnail, productDetails);
            productCell.append(productContent);

            const idCell = document.createElement("td");
            idCell.className = "admin-product-id";
            appendText(idCell, "strong", product.productId == null ? "—" : `#${product.productId}`);

            const categoryCell = document.createElement("td");
            categoryCell.className = "admin-product-category";
            categoryCell.textContent = product.categoryName || "—";

            const hotCell = document.createElement("td");
            hotCell.className = "admin-product-hot";
            const isHot = Boolean(product.hot);
            const hotBadge = document.createElement("span");
            hotBadge.className = `admin-product-hot-badge ${isHot ? "is-hot" : "is-normal"}`;
            hotBadge.textContent = isHot ? "Nổi bật" : "Không nổi bật";
            hotCell.append(hotBadge);

            row.append(categoryCell, idCell, hotCell, productCell);

            const discountPrice = validNumber(product.discountPrice);
            const originalPrice = validNumber(product.originalPrice);
            const discountPercent = validNumber(product.discountPercent);

            const discountPriceCell = document.createElement("td");
            discountPriceCell.className = "admin-product-price admin-product-price--discount";
            appendText(discountPriceCell, "strong", formatPrice(discountPrice)).className = "admin-product-current-price";

            const originalPriceCell = document.createElement("td");
            originalPriceCell.className = "admin-product-price admin-product-price--original";
            appendText(originalPriceCell, "span", formatPrice(originalPrice)).className = "admin-product-price-value";

            const discountPercentCell = document.createElement("td");
            discountPercentCell.className = "admin-product-discount-cell";
            if (discountPercent !== null && discountPercent > 0) {
                appendText(discountPercentCell, "span", `-${discountPercent}%`).className = "admin-product-discount";
            } else {
                appendText(discountPercentCell, "span", discountPercent === null ? "—" : `${discountPercent}%`).className = "admin-product-discount-none";
            }

            row.append(discountPriceCell, originalPriceCell, discountPercentCell);

            const stockCell = document.createElement("td");
            stockCell.className = "admin-product-stock";
            const stock = validNumber(product.stockQuantity);
            const stockText = document.createElement("strong");
            stockText.textContent = stock === null ? "—" : stock.toLocaleString("vi-VN");
            if (stock !== null && stock <= 5) {
                stockText.className = "admin-module-warning";
            }
            stockCell.append(stockText);
            row.append(stockCell);

            const actionCell = document.createElement("td");
            const actions = document.createElement("div");
            actions.className = "admin-product-actions";

            const editButton = document.createElement("button");
            editButton.className = "admin-product-action admin-product-action--edit";
            editButton.type = "button";
            editButton.dataset.productEdit = String(product.productId ?? "");
            editButton.setAttribute("aria-label", `Sửa ${product.productName || "sản phẩm"}`);
            editButton.title = "Sửa sản phẩm";
            editButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>';

            const deleteButton = document.createElement("button");
            deleteButton.className = "admin-product-action admin-product-action--delete";
            deleteButton.type = "button";
            deleteButton.dataset.productDelete = String(product.productId ?? "");
            deleteButton.dataset.productName = product.productName || "";
            deleteButton.setAttribute("aria-label", `Xóa ${product.productName || "sản phẩm"}`);
            deleteButton.title = "Xóa sản phẩm";
            deleteButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>';

            actions.append(editButton, deleteButton);
            actionCell.append(actions);
            row.append(actionCell);

            tbody.append(row);
        });
    }

    function getImageUrl(value) {
        if (typeof value !== "string" || !value.trim()) {
            return null;
        }

        try {
            const url = new URL(value, window.location.origin);
            return ["http:", "https:"].includes(url.protocol) ? url.href : null;
        } catch {
            return null;
        }
    }

    function validNumber(value) {
        if (value == null || value === "") {
            return null;
        }
        const number = Number(value);
        return Number.isFinite(number) ? number : null;
    }

    function formatPrice(value) {
        const price = validNumber(value);
        return price === null
            ? "—"
            : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price);
    }

    function appendText(parent, tagName, text) {
        const element = document.createElement(tagName);
        element.textContent = String(text);
        parent.append(element);
        return element;
    }

    function setText(selector, text) {
        document.querySelectorAll(selector).forEach((element) => {
            element.textContent = text;
        });
    }

    function addMessageRow(message) {
        if (!tbody) {
            return;
        }
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.className = "admin-table-message";
        cell.colSpan = 9;
        cell.textContent = message;
        row.append(cell);
        tbody.append(row);
    }

    function showError(message) {
        pageSummary = message;
        if (tbody) {
            tbody.replaceChildren();
            addMessageRow(message);
        }
        setText("[data-products-total], [data-products-page-count], [data-products-low-stock]", "—");
        setText("[data-products-summary]", message);
        const previousButton = productsPage.querySelector('[data-products-page="previous"]');
        const nextButton = productsPage.querySelector('[data-products-page="next"]');
        if (previousButton) {
            previousButton.disabled = true;
        }
        if (nextButton) {
            nextButton.disabled = true;
        }
    }
})();

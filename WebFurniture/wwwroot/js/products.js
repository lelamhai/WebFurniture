(() => {
    const adminPage = document.querySelector("[data-admin-page]");
    const productsPage = document.querySelector("[data-products-endpoint]");
    if (!adminPage || adminPage.hidden || !productsPage) {
        return;
    }

    const tbody = document.querySelector("[data-product-rows]");
    const searchInput = productsPage.querySelector("[data-products-search]");
    let requestId = 0;
    let currentPage = 1;
    let pageSummary = "";

    productsPage.addEventListener("click", (event) => {
        const button = event.target.closest("[data-products-page]");
        if (!button || button.disabled) {
            return;
        }

        const nextPage = button.dataset.productsPage === "next"
            ? currentPage + 1
            : currentPage - 1;
        loadProducts(nextPage);
    });
    searchInput?.addEventListener("input", applyProductSearch);

    loadProducts(1);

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
            applyProductSearch();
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
            row.append(categoryCell, idCell, productCell);

            const priceCell = document.createElement("td");
            priceCell.className = "admin-product-price";
            const discountPrice = validNumber(product.discountPrice);
            const originalPrice = validNumber(product.originalPrice);
            const discountPercent = validNumber(product.discountPercent) ?? 0;
            const hasDiscount = discountPercent > 0 && discountPrice !== null && originalPrice !== null;
            appendText(priceCell, "strong", formatPrice(hasDiscount ? discountPrice : discountPrice ?? originalPrice)).className = "admin-product-current-price";
            if (hasDiscount) {
                const priceMeta = document.createElement("span");
                priceMeta.className = "admin-product-price-meta";
                appendText(priceMeta, "small", formatPrice(originalPrice)).className = "admin-product-original-price";
                appendText(priceMeta, "span", `-${discountPercent}%`).className = "admin-product-discount";
                priceCell.append(priceMeta);
            }
            row.append(priceCell);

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
            editButton.setAttribute("aria-label", `Sửa ${product.productName || "sản phẩm"}`);
            editButton.title = "Sửa sản phẩm";
            editButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>';

            const deleteButton = document.createElement("button");
            deleteButton.className = "admin-product-action admin-product-action--delete";
            deleteButton.type = "button";
            deleteButton.setAttribute("aria-label", `Xóa ${product.productName || "sản phẩm"}`);
            deleteButton.title = "Xóa sản phẩm";
            deleteButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>';

            actions.append(editButton, deleteButton);
            actionCell.append(actions);
            row.append(actionCell);

            tbody.append(row);
        });
    }

    function applyProductSearch() {
        if (!tbody || !searchInput) {
            return;
        }

        const keyword = searchInput.value.trim().toLocaleLowerCase("vi");
        tbody.querySelector("[data-product-search-empty]")?.remove();
        const rows = [...tbody.querySelectorAll("[data-product-row]")];
        let visibleCount = 0;

        rows.forEach((row) => {
            const matches = !keyword || row.textContent.toLocaleLowerCase("vi").includes(keyword);
            row.hidden = !matches;
            if (matches) {
                visibleCount++;
            }
        });

        if (keyword && rows.length > 0 && visibleCount === 0) {
            const row = document.createElement("tr");
            row.dataset.productSearchEmpty = "";
            const cell = document.createElement("td");
            cell.className = "admin-table-message";
            cell.colSpan = 6;
            cell.textContent = "Không tìm thấy sản phẩm khớp trong trang hiện tại.";
            row.append(cell);
            tbody.append(row);
        }

        setText("[data-products-summary]", keyword
            ? `Tìm thấy ${visibleCount.toLocaleString("vi-VN")} / ${rows.length.toLocaleString("vi-VN")} sản phẩm trong trang hiện tại`
            : pageSummary);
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
        return price === null ? "—" : `${price.toLocaleString("vi-VN")} ₫`;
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
        cell.colSpan = 6;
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

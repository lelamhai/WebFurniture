(() => {
    const adminPage = document.querySelector("[data-admin-page]");
    const productsPage = document.querySelector("[data-products-endpoint]");
    const drawer = document.querySelector("#product-edit-drawer");
    const overlay = document.querySelector("[data-product-edit-overlay]");
    const editButtonTrigger = document.querySelector("[data-product-add]");
    const categorySelect = document.querySelector("[data-product-edit-category]");
    const message = document.querySelector("[data-product-edit-message]");
    const imageWrap = document.querySelector("[data-product-edit-image-wrap]");
    const image = document.querySelector("[data-product-edit-image]");
    const imageEmpty = document.querySelector("[data-product-edit-image-empty]");
    const editForm = drawer?.querySelector("[data-product-edit-form]");
    const editSubmitButton = drawer?.querySelector("[data-product-edit-submit]");

    if (!adminPage || adminPage.hidden || !productsPage || !drawer || !overlay) {
        return;
    }

    let categoriesCache = null;
    let categoriesRequest = null;
    let returnFocus = null;
    let productRequestId = 0;
    let activeProductId = null;

    productsPage.addEventListener("click", (event) => {
        const button = event.target.closest("[data-product-edit]");
        if (!button || !button.dataset.productEdit) {
            return;
        }
        openProductEdit(button.dataset.productEdit, button);
    });

    overlay.addEventListener("click", closeProductEdit);
    drawer.querySelectorAll("[data-product-edit-close]").forEach((button) => {
        button.addEventListener("click", closeProductEdit);
    });
    editForm?.addEventListener("submit", submitProductEdit);
    drawer.addEventListener("keydown", trapDrawerFocus);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !drawer.hidden) {
            closeProductEdit();
        }
    });

    async function openProductEdit(productId, trigger) {
        const requestId = ++productRequestId;
        activeProductId = productId;
        returnFocus = trigger || editButtonTrigger;
        editForm?.reset();
        clearProductFields();
        hideMessage();
        if (editSubmitButton) {
            editSubmitButton.disabled = true;
            editSubmitButton.textContent = "Lưu thay đổi";
        }
        if (categorySelect) {
            categorySelect.replaceChildren(new Option("Đang tải danh mục...", ""));
            categorySelect.disabled = true;
        }

        drawer.hidden = false;
        overlay.hidden = false;
        document.body.classList.add("admin-category-drawer-open");
        requestAnimationFrame(() => {
            drawer.classList.add("is-open");
            overlay.classList.add("is-open");
            drawer.setAttribute("aria-hidden", "false");
            returnFocus?.setAttribute("aria-expanded", "true");
            drawer.querySelector("[data-product-edit-close]")?.focus();
        });

        const token = localStorage.getItem("authToken");
        if (!token) {
            setMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        setMessage("Đang tải thông tin sản phẩm...", false);
        try {
            const [categories, product] = await Promise.all([
                loadCategories(token),
                loadProduct(productId, token)
            ]);
            if (requestId !== productRequestId) {
                return;
            }

            populateCategories(categories, product.categoryId);
            populateProduct(product);
            if (editSubmitButton) {
                editSubmitButton.disabled = false;
            }
            hideMessage();
        } catch (error) {
            if (requestId === productRequestId) {
                setMessage(error.message || "Không thể tải thông tin sản phẩm.");
            }
        }
    }

    async function submitProductEdit(event) {
        event.preventDefault();
        if (!editForm || !editSubmitButton || !activeProductId) {
            return;
        }

        if (!categorySelect?.value) {
            setMessage("Vui lòng chọn danh mục sản phẩm.");
            categorySelect?.focus();
            return;
        }

        const token = localStorage.getItem("authToken");
        if (!token) {
            setMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
            return;
        }

        editSubmitButton.disabled = true;
        editSubmitButton.textContent = "Đang lưu...";
        setMessage("Đang cập nhật sản phẩm...", false);

        try {
            const formData = new FormData(editForm);
            const hotCheckbox = editForm.querySelector('[name="Hot"]');
            if (hotCheckbox) {
                formData.set("Hot", hotCheckbox.checked ? "true" : "false");
            }

            const response = await fetch(`${productsPage.dataset.productsEndpoint}/${encodeURIComponent(activeProductId)}`, {
                method: "PUT",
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
                throw new Error(result?.message || result?.detail || result?.title || validationErrors || "Không thể cập nhật sản phẩm.");
            }

            setMessage("Cập nhật sản phẩm thành công.", false);
            document.dispatchEvent(new CustomEvent("products:updated"));
            window.setTimeout(closeProductEdit, 500);
        } catch (error) {
            setMessage(error.message || "Không thể cập nhật sản phẩm. Vui lòng thử lại.");
        } finally {
            editSubmitButton.disabled = false;
            editSubmitButton.textContent = "Lưu thay đổi";
        }
    }

    async function loadCategories(token) {
        if (categoriesCache) {
            return categoriesCache;
        }
        if (!categoriesRequest) {
            categoriesRequest = (async () => {
                const response = await fetch("/Admin/CategoriesData", {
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
                if (!response.ok) {
                    throw new Error(result?.message || result?.title || "Không thể tải danh mục.");
                }
                if (!Array.isArray(result)) {
                    throw new Error("Categories API không trả về danh sách danh mục hợp lệ.");
                }
                categoriesCache = result.filter((category) => category.categoryId != null);
                return categoriesCache;
            })();
        }

        try {
            return await categoriesRequest;
        } finally {
            categoriesRequest = null;
        }
    }

    async function loadProduct(productId, token) {
        const response = await fetch(`${productsPage.dataset.productsEndpoint}/${encodeURIComponent(productId)}`, {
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
        if (!response.ok) {
            throw new Error(result?.message || result?.detail || result?.title || "Không thể tải thông tin sản phẩm.");
        }

        const product = result?.item ?? result?.product ?? result;
        if (!product || typeof product !== "object" || Array.isArray(product)) {
            throw new Error("Products API không trả về thông tin sản phẩm hợp lệ.");
        }
        return product;
    }

    function populateCategories(categories, selectedCategoryId) {
        if (!categorySelect) {
            return;
        }

        categorySelect.replaceChildren(new Option("Chọn danh mục", ""));
        categories.forEach((category) => {
            categorySelect.add(new Option(
                String(category.categoryName || `Danh mục ${category.categoryId}`),
                String(category.categoryId)
            ));
        });
        categorySelect.value = selectedCategoryId == null ? "" : String(selectedCategoryId);
        categorySelect.disabled = categories.length === 0;
    }

    function populateProduct(product) {
        const dimensions = product.dimensions || {};
        const values = {
            productName: product.productName,
            description: product.description,
            originalPrice: product.originalPrice ?? product.price,
            discountPrice: product.discountPrice,
            stockQuantity: product.stockQuantity,
            color: product.color,
            upholsteryMaterial: product.upholsteryMaterial,
            baseMaterial: product.baseMaterial,
            lengthCm: dimensions.lengthCm,
            widthCm: dimensions.widthCm,
            heightCm: dimensions.heightCm,
            weightKg: dimensions.weightKg,
            hot: Boolean(product.hot)
        };

        drawer.querySelectorAll("[data-edit-field]").forEach((field) => {
            const value = values[field.dataset.editField];
            if (field.type === "checkbox") {
                field.checked = Boolean(value);
            } else {
                field.value = value == null ? "" : String(value);
            }
        });

        const productImageUrl = getImageUrl(product.imageUrl);
        if (imageWrap) {
            imageWrap.hidden = false;
        }
        if (image && imageEmpty) {
            image.hidden = !productImageUrl;
            imageEmpty.hidden = Boolean(productImageUrl);
            if (productImageUrl) {
                image.src = productImageUrl;
                image.alt = `Ảnh sản phẩm ${product.productName || ""}`;
            } else {
                image.removeAttribute("src");
            }
        }
    }

    function clearProductFields() {
        drawer.querySelectorAll("[data-edit-field]").forEach((field) => {
            if (field.type === "checkbox") {
                field.checked = false;
            } else {
                field.value = "";
            }
        });
        const imageInput = editForm?.querySelector('input[type="file"]');
        if (imageInput) {
            imageInput.value = "";
        }
        if (imageWrap) {
            imageWrap.hidden = true;
        }
        image?.removeAttribute("src");
        if (image) {
            image.hidden = true;
        }
        if (imageEmpty) {
            imageEmpty.hidden = true;
        }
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

    function closeProductEdit() {
        if (drawer.hidden) {
            return;
        }
        drawer.classList.remove("is-open");
        overlay.classList.remove("is-open");
        drawer.setAttribute("aria-hidden", "true");
        returnFocus?.setAttribute("aria-expanded", "false");
        window.setTimeout(() => {
            if (drawer.classList.contains("is-open")) {
                return;
            }
            drawer.hidden = true;
            overlay.hidden = true;
            if (!document.querySelector(".admin-category-drawer:not([hidden])")) {
                document.body.classList.remove("admin-category-drawer-open");
            }
            returnFocus?.focus();
            returnFocus = null;
        }, 250);
    }

    function setMessage(text, isError = true) {
        if (!message) {
            return;
        }
        message.textContent = text;
        message.classList.toggle("is-error", isError);
        message.classList.toggle("is-notice", !isError);
        message.hidden = false;
    }

    function hideMessage() {
        if (message) {
            message.hidden = true;
            message.textContent = "";
        }
    }

    function trapDrawerFocus(event) {
        if (event.key !== "Tab") {
            return;
        }
        const focusable = [...drawer.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)")];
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
})();

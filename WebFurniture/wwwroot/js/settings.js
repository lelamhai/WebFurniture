(() => {
    const adminPage = document.querySelector("[data-admin-page]");
    const settingsPage = document.querySelector("[data-settings-endpoint]");
    if (!adminPage || adminPage.hidden || !settingsPage) {
        return;
    }

    const endpoint = settingsPage.dataset.settingsEndpoint;
    const form = settingsPage.querySelector("[data-settings-form]");
    const saveButton = settingsPage.querySelector("[data-settings-save]");
    const defaultSaveText = saveButton?.textContent?.trim() || "Lưu thay đổi";
    const messageElement = settingsPage.querySelector("[data-settings-message]");
    const updatedAtElement = settingsPage.querySelector("[data-settings-updated-at]");
    const idInput = document.querySelector("#storeInformationId");
    const storeNameInput = document.querySelector("#storeName");
    const contactEmailInput = document.querySelector("#contactEmail");
    const phoneInput = document.querySelector("#storePhone");
    const addressInput = document.querySelector("#storeAddress");
    const timeworkInput = document.querySelector("#storeTimework");
    const facebookInput = document.querySelector("#storeFacebook");
    const tiktokInput = document.querySelector("#storeTiktok");
    const longitudeInput = document.querySelector("#storeLongitude");
    const latitudeInput = document.querySelector("#storeLatitude");
    let isSaving = false;

    function showMessage(text, type = "notice") {
        if (!messageElement) {
            return;
        }

        messageElement.textContent = text;
        messageElement.classList.toggle("is-error", type === "error");
        messageElement.classList.toggle("is-success", type === "success");
        messageElement.classList.toggle("is-notice", type === "notice");
        messageElement.setAttribute("role", type === "error" ? "alert" : "status");
        messageElement.hidden = false;
    }

    function hideMessage() {
        if (!messageElement) {
            return;
        }

        messageElement.hidden = true;
        messageElement.textContent = "";
    }

    function getErrorMessage(result, fallback) {
        if (result?.message) {
            return result.message;
        }

        if (result?.errors && typeof result.errors === "object") {
            const messages = Object.values(result.errors).flat().filter(Boolean);
            if (messages.length > 0) {
                return messages.join(" ");
            }
        }

        return result?.title || fallback;
    }

    function parseOptionalNumber(rawValue) {
        const trimmed = String(rawValue ?? "").trim();
        if (trimmed === "") {
            return null;
        }

        const parsed = Number(trimmed);
        return Number.isFinite(parsed) ? parsed : null;
    }

    function formatUpdatedAt(value) {
        if (!value) {
            return "";
        }

        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return "";
        }

        return `Cập nhật lần cuối: ${parsed.toLocaleString("vi-VN")}`;
    }

    function fillForm(data) {
        if (idInput && Object.prototype.hasOwnProperty.call(data, "storeInformationId")) {
            idInput.value = data.storeInformationId ?? "";
        }
        if (storeNameInput) {
            storeNameInput.value = data.storeName ?? "";
        }
        if (contactEmailInput) {
            contactEmailInput.value = data.contactEmail ?? "";
        }
        if (phoneInput) {
            phoneInput.value = data.phone ?? "";
        }
        if (addressInput) {
            addressInput.value = data.address ?? "";
        }
        if (timeworkInput) {
            timeworkInput.value = data.timework ?? "";
        }
        if (facebookInput) {
            facebookInput.value = data.facebook ?? "";
        }
        if (tiktokInput) {
            tiktokInput.value = data.tiktok ?? "";
        }
        if (longitudeInput) {
            longitudeInput.value = data.longitude ?? "";
        }
        if (latitudeInput) {
            latitudeInput.value = data.latitude ?? "";
        }

        if (updatedAtElement && Object.prototype.hasOwnProperty.call(data, "updatedAt")) {
            const updatedText = formatUpdatedAt(data.updatedAt);
            updatedAtElement.textContent = updatedText;
            updatedAtElement.hidden = !updatedText;
        }
    }

    async function loadStoreInformation() {
        const token = localStorage.getItem("authToken");
        if (!token) {
            showMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.", "error");
            return;
        }

        showMessage("Đang tải thông tin cửa hàng...", "notice");

        try {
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
                throw new Error("StoreInformation API trả về dữ liệu JSON không hợp lệ.");
            }

            if (!response.ok) {
                throw new Error(getErrorMessage(result, "Không thể tải thông tin cửa hàng."));
            }

            if (!result || typeof result !== "object" || Array.isArray(result)) {
                throw new Error("StoreInformation API không trả về dữ liệu hợp lệ.");
            }

            fillForm(result);
            hideMessage();
        } catch (error) {
            showMessage(error.message || "Không thể tải thông tin cửa hàng. Vui lòng thử lại.", "error");
        }
    }

    async function saveStoreInformation(event) {
        event.preventDefault();
        if (isSaving) {
            return;
        }

        const token = localStorage.getItem("authToken");
        if (!token) {
            showMessage("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.", "error");
            return;
        }

        const payload = {
            storeName: storeNameInput?.value.trim() || "",
            contactEmail: contactEmailInput?.value.trim() || "",
            phone: phoneInput?.value.trim() || "",
            address: addressInput?.value.trim() || "",
            timework: timeworkInput?.value.trim() || "",
            facebook: facebookInput?.value.trim() || "",
            tiktok: tiktokInput?.value.trim() || "",
            longitude: parseOptionalNumber(longitudeInput?.value),
            latitude: parseOptionalNumber(latitudeInput?.value)
        };

        isSaving = true;
        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = "Đang lưu...";
        }
        showMessage("Đang lưu thay đổi...", "notice");

        try {
            const response = await fetch(endpoint, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });
            const responseText = await response.text();
            let result = null;

            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch {
                    throw new Error("StoreInformation API trả về dữ liệu JSON không hợp lệ.");
                }
            }

            if (!response.ok) {
                throw new Error(getErrorMessage(result, "Không thể lưu thông tin cửa hàng."));
            }

            if (result && typeof result === "object" && !Array.isArray(result)) {
                fillForm(result);
            }

            showMessage("Lưu thông tin cửa hàng thành công.", "success");
        } catch (error) {
            showMessage(error.message || "Không thể lưu thông tin cửa hàng. Vui lòng thử lại.", "error");
        } finally {
            isSaving = false;
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = defaultSaveText;
            }
        }
    }

    form?.addEventListener("submit", saveStoreInformation);
    loadStoreInformation();
})();

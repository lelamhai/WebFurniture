(() => {
    const forms = document.querySelectorAll("[data-auth-form]");
    const accessDenied = new URLSearchParams(window.location.search).get("accessDenied");

    if (accessDenied === "1") {
        const message = document.querySelector("[data-auth-message]");
        if (message) {
            showMessage(message, "Tài khoản của bạn không có quyền truy cập hệ thống quản trị.", false);
        }
    }

    forms.forEach((form) => {
        form.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!form.reportValidity()) {
                return;
            }

            const formType = form.dataset.authForm;
            const formData = new FormData(form);
            const message = document.querySelector("[data-auth-message]");
            const submitButton = form.querySelector("[type='submit']");
            const originalButtonText = submitButton.textContent;
            const payload = {
                email: formData.get("email"),
                password: formData.get("password")
            };

            if (formType === "register") {
                if (formData.get("password") !== formData.get("confirmPassword")) {
                    showMessage(message, "Mật khẩu xác nhận không khớp.", false);
                    return;
                }

                payload.name = formData.get("name");
            }

            const apiBaseUrl = "https://serverfurniture-dadca2f3c9hbf8h3.westus3-01.azurewebsites.net";
            const endpoint = formType === "login"
                ? `${apiBaseUrl}/api/Auth/login`
                : `${apiBaseUrl}/api/Auth/register`;
            submitButton.disabled = true;
            submitButton.textContent = "Đang xử lý...";
            message.classList.add("d-none");

            try {
                const response = await fetch(endpoint, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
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
                    throw new Error(getErrorMessage(result, "Yêu cầu không thành công. Vui lòng thử lại."));
                }

                if (formType === "login") {
                    const roleId = Number(result.user?.roleId);
                    if (![1, 2, 3].includes(roleId)) {
                        localStorage.removeItem("authToken");
                        sessionStorage.removeItem("webFurnitureRoleId");
                        sessionStorage.removeItem("webFurnitureUser");
                        showMessage(message, "Tài khoản của bạn không có quyền truy cập hệ thống quản trị.", false);
                        return;
                    }

                    const token = result.token || result.accessToken;
                    if (!token) {
                        throw new Error("Đăng nhập thành công nhưng API không trả về token.");
                    }

                    localStorage.setItem("authToken", token);
                    sessionStorage.setItem("webFurnitureRoleId", String(roleId));
                    sessionStorage.setItem("webFurnitureUser", JSON.stringify({
                        userId: result.user.userId,
                        fullName: result.user.fullName,
                        email: result.user.email,
                        roleId,
                        avatar: result.user.avatar
                    }));
                    window.location.assign("/Admin/Orders");
                    return;
                }

                showMessage(message, "Đăng ký thành công. Bạn có thể đăng nhập ngay bây giờ.", true);
                form.reset();
            } catch (error) {
                showMessage(message, error.message || "Không thể kết nối đến máy chủ. Vui lòng thử lại.", false);
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
            }
        });
    });

    function getErrorMessage(result, fallback) {
        if (result.message || result.title) {
            return result.message || result.title;
        }

        if (result.errors && typeof result.errors === "object") {
            return Object.values(result.errors).flat().join(" ");
        }

        return fallback;
    }

    function showMessage(element, text, isSuccess) {
        element.textContent = text;
        element.classList.remove("d-none", "alert-success", "alert-danger");
        element.classList.add(isSuccess ? "alert-success" : "alert-danger");
    }
})();

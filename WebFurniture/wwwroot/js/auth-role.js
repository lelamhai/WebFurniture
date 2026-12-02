(() => {
    const roleClaimNames = [
        "role",
        "roles",
        "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"
    ];

    function getClaims() {
        const token = localStorage.getItem("authToken");
        if (!token) {
            return null;
        }

        const parts = token.split(".");
        if (parts.length !== 3) {
            return null;
        }

        try {
            const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
            const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
            const bytes = Uint8Array.from(atob(paddedBase64), (character) => character.charCodeAt(0));
            const claims = JSON.parse(new TextDecoder().decode(bytes));

            if (claims.exp && Date.now() >= claims.exp * 1000) {
                localStorage.removeItem("authToken");
                return null;
            }

            return claims;
        } catch {
            return null;
        }
    }

    function hasRole(expectedRole) {
        const storedRoleId = sessionStorage.getItem("webFurnitureRoleId");
        if (storedRoleId !== null) {
            return storedRoleId === String(expectedRole);
        }

        const claims = getClaims();
        if (!claims) {
            return false;
        }

        const claimName = roleClaimNames.find((name) => claims[name] !== undefined);
        if (!claimName) {
            return false;
        }

        const roles = Array.isArray(claims[claimName]) ? claims[claimName] : [claims[claimName]];
        return roles.some((role) => String(role) === String(expectedRole));
    }

    window.webFurnitureAuth = { hasRole };

    document.querySelectorAll("[data-admin-link]").forEach((link) => {
        link.hidden = !hasRole(1);
    });
})();

const healthStatus = document.getElementById("health-status");

async function checkHealth() {

    healthStatus.classList.remove("healthy", "unhealthy");

    // Local HTML preview does not have a web server.
    if (window.location.protocol === "file:") {
        healthStatus.textContent = "Local preview";
        return;
    }

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 5000);

    try {

        const response = await fetch("/health", {
            method: "GET",
            cache: "no-store",
            signal: controller.signal
        });

        if (response.status !== 200) {
            throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.text();

        if (result.trim() !== "OK") {
            throw new Error("Invalid health response");
        }

        healthStatus.textContent = "Healthy";
        healthStatus.classList.add("healthy");

    } catch (error) {

        healthStatus.textContent = "Unhealthy";
        healthStatus.classList.add("unhealthy");

        console.error("Health check failed:", error);

    } finally {

        clearTimeout(timeout);

    }
}

// Check immediately when the page loads.
checkHealth();

// Repeat the health check every 30 seconds.
setInterval(checkHealth, 30000);
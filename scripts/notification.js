let announcementTimer;
let fadeTimer;
let removalTimer;

// Display a notification to the user.
export function showToast(message, type = "success") {
    // Cancel any pending notification timers
    clearTimeout(announcementTimer);
    clearTimeout(fadeTimer);
    clearTimeout(removalTimer);

    // Remove any existing notification
    const existingToast = document.querySelector(".toast");
    existingToast?.remove();

    const toast = document.createElement("div");

    toast.classList.add("toast", `toast-${type}`);
    toast.textContent = message;

    document.body.appendChild(toast);

    // Announce the notification to screen reader users
    const liveRegion = document.getElementById(
        type === "error" ? "toast-alert" : "toast-status"
    );

    if (liveRegion) {
        liveRegion.textContent = "";

        announcementTimer = setTimeout(function() {
            liveRegion.textContent = message;
        }, 100);
    }

    // Begin fading out the notification.
    fadeTimer = setTimeout(function() {
        toast.classList.add("fade-out");
    }, 4700);

    // Remove the notification after five seconds.
    removalTimer = setTimeout(function() {
        toast.remove();
    }, 5000);
}
// Display a notification to the user.
export function showToast(message, type = "success") {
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

        setTimeout(function() {
            liveRegion.textContent = message;
        }, 100);
    }

    // Begin fading out the notification.
    setTimeout(function() {
        toast.classList.add("fade-out");
    }, 4700);

    // Remove the notification after five seconds.
    setTimeout(function() {
        toast.remove();
    }, 5000);
}
// Display a notification to the user.
export function showToast(message, type = "success") {
    // Remove any existing notification
    const existingToast = document.querySelector(".toast");
    existingToast?.remove();

    const toast = document.createElement("div");

    toast.classList.add("toast", `toast-${type}`);
    toast.textContent = message;

    document.body.appendChild(toast);

    //Remove the notification after five seconds
    setTimeout(function() {
        toast.remove();
    }, 5000);
}
// Display a notification to the user.
export function showToast(message, type = "success") {
    const toast = document.createElement("div");

    toast.classList.add("toast", `toast-${type}`);
    toast.textContent = message;

    document.body.appendChild(toast);
}
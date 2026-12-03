let announcementTimer;
let fadeTimer;
let removalTimer;
let previousFocus = null;

// Display a notification to the user.
export function showToast(message, type = "success", triggerElement = null) {
    // Cancel any pending notification timers
    clearTimeout(announcementTimer);
    clearTimeout(fadeTimer);
    clearTimeout(removalTimer);

    // Check whether an existing notification has focus
    const existingToast = document.querySelector(".toast");

    const transferFocus = existingToast?.contains(document.activeElement) ?? false;

    // Remember the triggering element for focus restoration
    if (triggerElement) {
        previousFocus = triggerElement;
    } else if (!transferFocus) {
        previousFocus = document.activeElement;
    }

    // Remove any existing notification
    existingToast?.remove();

    const toast = document.createElement("div");

    toast.classList.add("toast", `toast-${type}`);

    // Create the notification message
    const toastMessage = document.createElement("span");
    toastMessage.classList.add("toast-message");
    toastMessage.textContent = message;

    // Create the dismiss button
    const dismissButton = document.createElement("button");
    dismissButton.type = "button";
    dismissButton.classList.add("toast-dismiss");
    dismissButton.textContent = "\u00D7";
    dismissButton.setAttribute("aria-label", "Dismiss notification");
    dismissButton.title = "Dismiss notification (Esc)";
    dismissButton.setAttribute("aria-keyshortcuts", "Escape");

    // Handle manual dismissal
    dismissButton.addEventListener("click", function(){
        clearTimeout(announcementTimer);
        clearTimeout(fadeTimer);
        clearTimeout(removalTimer);

        const restoreFocus = toast.contains(document.activeElement);

        toast.remove();

        // Restore keyboard focus to the previous element
        if (restoreFocus && previousFocus?.isConnected && !previousFocus.disabled) {
            previousFocus.focus();
        }
    });

    toast.appendChild(toastMessage);
    toast.appendChild(dismissButton);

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

    // Schedule Automatic dismissal
    function scheduleDismissal() {
        // Cancel any previously scheduled dismissal
        clearTimeout(fadeTimer);
        clearTimeout(removalTimer);

        if (type !== "error" && toast.isConnected) {
            // Begin fading out the notification.
            fadeTimer = setTimeout(function() {
            toast.classList.add("fade-out");
            }, 4700);

            // Remove the notification after five seconds.
            removalTimer = setTimeout(function() {
            toast.remove();
            }, 5000);
        } 
    }

    scheduleDismissal();
    
    // Pause automatic dismissal while the toast has focus
    toast.addEventListener("focusin", function() {
        clearTimeout(fadeTimer);
        clearTimeout(removalTimer);

        toast.classList.remove("fade-out");
    });

    // Restart automatic dismissal when focus leaves
    toast.addEventListener("focusout", function(event) {
        if (!toast.contains(event.relatedTarget)&&
            !toast.matches(":hover")
        ) {
            scheduleDismissal();
        }
    });

    // Pause automatic dismissal while hovering
    toast.addEventListener("mouseenter", function() {
        clearTimeout(fadeTimer);
        clearTimeout(removalTimer);

        toast.classList.remove("fade-out");
    });

    // Restart automatic dismissal when the mouse leaves
    toast.addEventListener("mouseleave", function() {
        if (!toast.contains(document.activeElement)) {
            scheduleDismissal();
        }
    });

    // Preserve keyboard focus when replacing a notification
    if (transferFocus) {
        dismissButton.focus({ preventScroll: true });
    }
}

// Allow global keyboard dismissal of notifications
document.addEventListener("keydown", function(event) {
    if(event.key !== "Escape" || event.defaultPrevented) {
        return;
    }

    // Do not interfere with an open modal dialog
    if (document.querySelector("dialog[open]")) {
        return;
    }

    const dismissButton = document.querySelector(".toast-dismiss");

    if (dismissButton) {
        dismissButton.click();
    }
});
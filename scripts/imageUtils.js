const placeholderImage = "images/lego-placeholder.svg";
const placeholderAlt = "LEGO set image unavailable";

export function setImageWithFallback(imageElement, imageUrl, altText) {
    imageElement.addEventListener("error", function() {
        imageElement.alt = placeholderAlt;
        imageElement.src = placeholderImage;
    }, { once: true });

    imageElement.alt = imageUrl ? altText : placeholderAlt;
    imageElement.src = imageUrl || placeholderImage;
}
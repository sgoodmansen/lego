/**
 * Assigns an image source and alternative text, using a
 * placeholder when the original image is missing or fails to load.
 *
 * @param {HTMLImageElement} imageElement - Image element to update.
 * @param {string|null|undefined} imageUrl - Original image URL.
 * @param {string} altText - Alternative text for the original image.
 */

const placeholderImage = "images/lego-placeholder.svg";
const placeholderAlt = "LEGO set image unavailable";

export function getThumbnailUrl(imageUrl, size = 400) {
    if (typeof imageUrl !== "string" || !imageUrl) {
        return imageUrl;
    }

    const originalPrefix =
        "https://cdn.rebrickable.com/media/sets/";

    const thumbnailPrefix =
        "https://cdn.rebrickable.com/media/thumbs/sets/";

    if (!imageUrl.startsWith(originalPrefix)) {
        return imageUrl;
    }

    if (![180, 300, 400, 600].includes(size)) {
        return imageUrl;
    }

    const url = new URL(imageUrl);

    return (
        thumbnailPrefix +
        url.pathname.replace("/media/sets/", "") +
        `/${size}x${size}p.jpg`
    );
}

export function setImageWithFallback(
    imageElement,
    imageUrl,
    altText,
    thumbnailSize = null
) {
    const originalUrl =
        typeof imageUrl === "string" && imageUrl.trim()
            ? imageUrl
            : null;

    const preferredUrl = thumbnailSize
        ? getThumbnailUrl(originalUrl, thumbnailSize)
        : originalUrl;

    imageElement.onerror = function () {
        if (originalUrl && preferredUrl !== originalUrl) {
            imageElement.onerror = function () {
                imageElement.onerror = null;
                imageElement.alt = placeholderAlt;
                imageElement.src = placeholderImage;
            };

            imageElement.src = originalUrl;
        } else {
            imageElement.onerror = null;
            imageElement.alt = placeholderAlt;
            imageElement.src = placeholderImage;
        }
    };

    imageElement.alt = originalUrl ? altText : placeholderAlt;
    imageElement.src = preferredUrl || placeholderImage;

    if (!originalUrl) {
        imageElement.onerror = null;
    }
}

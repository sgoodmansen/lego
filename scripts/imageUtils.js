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

export function setImageWithFallback(imageElement, imageUrl, altText) {
  imageElement.addEventListener(
    "error",
    function () {
      imageElement.alt = placeholderAlt;
      imageElement.src = placeholderImage;
    },
    { once: true },
  );

  imageElement.alt = imageUrl ? altText : placeholderAlt;
  imageElement.src = imageUrl || placeholderImage;
}

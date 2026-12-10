// ========================================
// Module imports
// ========================================
import { addToCollection, findSetInCollection } from "./collectionStorage.js";
import { showToast } from "./notification.js";
import { setImageWithFallback } from "./imageUtils.js";

// ========================================
// DOM references
// ========================================
const legoContainer = document.querySelector("#lego-sets");
const paginationContainer = document.querySelector("#pagination");
const loadingStatus = document.querySelector("#loading-status");
const searchInput = document.getElementById("search");
const searchForm = document.querySelector("#search-form");
const clearButton = document.getElementById("clear-btn");

// ========================================
// Search configuration
// ========================================
const PAGE_SIZE = 18;
const API_TIMEOUT_MS = 15000;

// ========================================
// Search state
// ========================================
let currentController = null;
let currentPage = 1;
let currentSearchTerm = "";

// Display accessible search status messages
function updateSearchStatus(message) {
  const statusMessage = document.createElement("p");

  statusMessage.textContent = message;
  statusMessage.classList.add("search-status");

  loadingStatus.replaceChildren(statusMessage);
}

// Search form event listeners
searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  searchSets();
});

searchInput.addEventListener("input", function () {
  searchInput.setCustomValidity("");
});

// Clear search and reset state
clearButton.addEventListener("click", () => {
  //Clear the search field and validation
  searchInput.value = "";
  searchInput.setCustomValidity("");

  // Cancel any active API request
  if (currentController) {
    currentController.abort();
    currentController = null;
  }

  // Reset search state
  currentSearchTerm = "";
  currentPage = 1;

  // Remove results and pagination
  legoContainer.replaceChildren();
  paginationContainer.replaceChildren();

  // Announce that the search results have been cleared
  updateSearchStatus("Search results cleared.");

  // Remove the loading state
  legoContainer.classList.remove("is-loading");

  // Return keyboard focus to the search field
  searchInput.focus();
});

// Search input validation
function searchSets() {
  const query = searchInput.value.trim();

  if (query === "") {
    searchInput.setCustomValidity("Please enter a LEGO set name or number.");
    searchInput.reportValidity();
    return;
  }

  searchInput.setCustomValidity("");
  loadLegoSets(query);
}

// Retrieve LEGO sets from the API
async function loadLegoSets(
  searchTerm,
  page = 1,
  focusButton = null,
  focusFirstResult = false,
) {
  currentSearchTerm = searchTerm;
  currentPage = page;

  // to cancel an earlier search when a new search begins
  if (currentController) {
    currentController.abort();
  }
  currentController = new AbortController();
  const controller = currentController;

  // Combine manual cancellation with automatic timeout protection.
  const timeoutSignal = AbortSignal.timeout(API_TIMEOUT_MS);
  const signal = AbortSignal.any([controller.signal, timeoutSignal]);

  paginationContainer.replaceChildren();
  legoContainer.classList.add("is-loading");

  const loadingMessage = document.createElement("p");
  loadingMessage.textContent = "Loading LEGO sets...";
  loadingMessage.classList.add("loading-message");

  loadingStatus.replaceChildren(loadingMessage);

  try {
    const response = await fetch(
      `/.netlify/functions/searchLegoSets?search=${encodeURIComponent(searchTerm)}&page=${page}`,
      { signal },
    );

    if (response.status === 504) {
      throw new DOMException(
        "Server-side API request timed out.",
        "TimeoutError",
      );
    }

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();

    const apiSets = data.results.map(function (set) {
      return {
        setNumber: set.set_num,
        name: set.name,
        year: set.year,
        pieces: set.num_parts,
        image: set.set_img_url,
        theme: `Theme ID: ${set.theme_id}`,
      };
    });

    // Prevent outdated results from displaying
    if (controller !== currentController) {
      return;
    }

    displayApiSets(apiSets);
    displayPagination(data.count, focusButton);

    // Announce search results
    const totalResults = data.count;
    const totalPages = Math.ceil(totalResults / PAGE_SIZE);

    if (totalResults === 0) {
      updateSearchStatus("No LEGO sets found.");
    } else if (totalResults === 1) {
      updateSearchStatus("1 LEGO set found.");
    } else if (totalPages > 1) {
      updateSearchStatus(
        `${totalResults.toLocaleString()} LEGO sets found. Showing page ${currentPage} of ${totalPages}.`,
      );
    } else {
      updateSearchStatus(`${totalResults.toLocaleString()} LEGO sets found.`);
    }

    if (focusFirstResult && apiSets.length > 0) {
      const firstResultLink = legoContainer.querySelector(".set-card a");

      if (firstResultLink) {
        firstResultLink.focus({ preventScroll: true });
      }
    }
  } catch (error) {
    // Ignore intentional cancellations and outdated requests.
    if (controller.signal.aborted || controller !== currentController) {
      return;
    }

    // Identify browser-side or server-side timeouts.
    const isTimeout = timeoutSignal.aborted || error.name === "TimeoutError";

    loadingStatus.replaceChildren();

    console.error("Unable to load LEGO sets:", error);

    legoContainer.replaceChildren();

    const errorMessage = document.createElement("p");

    errorMessage.textContent = isTimeout
      ? "LEGO set search timed out. Please try again."
      : "Unable to load LEGO sets. Please try again.";

    errorMessage.setAttribute("role", "alert");

    legoContainer.appendChild(errorMessage);
  } finally {
    if (controller === currentController) {
      legoContainer.classList.remove("is-loading");
      currentController = null;
    }
  }
}

// Retrieve LEGO set theme information
async function getThemeName(setNumber) {
  const timeoutSignal = AbortSignal.timeout(API_TIMEOUT_MS);

  try {
    const response = await fetch(
      `/.netlify/functions/getLegoSet?set=${encodeURIComponent(setNumber)}`,
      { signal: timeoutSignal },
    );

    if (response.status === 504) {
      throw new DOMException(
        "Server-side API request timed out.",
        "TimeoutError",
      );
    }

    if (!response.ok) {
      throw new Error(`Unable to retrieve set: ${setNumber}`);
    }

    const data = await response.json();

    return data.theme_name;
  } catch (error) {
    if (timeoutSignal.aborted) {
      throw new DOMException(
        "Theme information request timed out.",
        "TimeoutError",
      );
    }

    throw error;
  }
}

// Render search results and empty states
function displayApiSets(sets) {
  legoContainer.replaceChildren();

  if (sets.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.classList.add("empty-state");

    const heading = document.createElement("h2");
    heading.textContent = "No LEGO sets found";

    const message = document.createElement("p");
    message.textContent = "Try a different keyword, theme, or LEGO set number";

    const suggestions = document.createElement("div");
    suggestions.classList.add("search-suggestions");

    const suggestedSearches = ["Star Wars", "Technic", "Harry Potter", "42179"];

    suggestedSearches.forEach(function (term) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = term;

      button.addEventListener("click", function () {
        searchInput.value = term;
        searchInput.setCustomValidity("");
        loadLegoSets(term, 1, null, true);
      });

      suggestions.appendChild(button);
    });

    emptyState.appendChild(heading);
    emptyState.appendChild(message);
    emptyState.appendChild(suggestions);

    legoContainer.appendChild(emptyState);
    return;
  }

  let collectionAvailable = true;

  sets.forEach(function (set, index) {
    const card = document.createElement("article");
    card.classList.add("set-card");

    let existingSet;

    if (collectionAvailable) {
      try {
        existingSet = findSetInCollection(set.setNumber);
      } catch (error) {
        collectionAvailable = false;

        console.error("Unable to load LEGO collection:", error);

        showToast("Unable to load your LEGO collection.", "error");
      }
    }

    const cardInfo = document.createElement("div");
    cardInfo.classList.add("set-info");

    const image = document.createElement("img");

    image.loading = index < 2 ? "eager" : "lazy";

    if (index === 0) {
      image.fetchPriority = "high";
    }

    setImageWithFallback(image, set.image, set.name, 400);

    const detailsParams = new URLSearchParams({
      set: set.setNumber,
      from: "explore",
    });

    const detailsUrl = `set-details.html?${detailsParams.toString()}`;

    const imageLink = document.createElement("a");
    imageLink.href = detailsUrl;
    imageLink.appendChild(image);

    const name = document.createElement("h2");
    const detailsLink = document.createElement("a");
    detailsLink.href = detailsUrl;
    detailsLink.textContent = set.name;

    name.appendChild(detailsLink);

    const detailsBadge = document.createElement("a");
    detailsBadge.href = detailsUrl;
    detailsBadge.classList.add("view-details-link");
    detailsBadge.textContent = "View Details";
    detailsBadge.setAttribute("aria-label", `View details for ${set.name}`);

    const number = document.createElement("p");
    number.textContent = `Set Number: ${set.setNumber}`;

    const pieces = document.createElement("p");
    pieces.textContent = `Pieces: ${set.pieces.toLocaleString()}`;

    const collectionStatus = document.createElement("p");
    collectionStatus.classList.add("collection-status");

    if (existingSet) {
      collectionStatus.textContent = `In My Collection · Qty: ${existingSet.quantity}`;
    }

    card.appendChild(imageLink);

    cardInfo.appendChild(name);
    cardInfo.appendChild(detailsBadge);
    cardInfo.appendChild(number);
    cardInfo.appendChild(pieces);

    if (existingSet) {
      cardInfo.appendChild(collectionStatus);
    }

    const addButton = document.createElement("button");

    addButton.type = "button";
    addButton.textContent = existingSet ? "Add Another" : "Add to Collection";
    addButton.classList.add("add-to-collection-btn");

    if (!collectionAvailable) {
      addButton.disabled = true;
      addButton.textContent = "Collection Unavailable";
    }

    // Add LEGO set to My Collection
    addButton.addEventListener("click", async function () {
      const originalButtonText = addButton.textContent;

      addButton.disabled = true;
      addButton.textContent = "Adding...";

      try {
        const collectedSet = findSetInCollection(set.setNumber);
        const themeName =
          collectedSet?.theme || (await getThemeName(set.setNumber));

        const selectedSet = {
          setNumber: set.setNumber,
          name: set.name,
          theme: themeName,
          year: set.year,
          numParts: set.pieces,
          imageUrl: set.image,
          quantity: 1,
          source: "rebrickable",
        };

        addToCollection(selectedSet);
        addButton.textContent = "Add Another";

        const updatedSet = findSetInCollection(set.setNumber);

        if (updatedSet) {
          collectionStatus.textContent = `In My Collection · Qty: ${updatedSet.quantity}`;

          if (!collectionStatus.isConnected) {
            cardInfo.insertBefore(collectionStatus, addButton);
          }

          if (updatedSet.quantity === 1) {
            showToast(
              `${set.name} successfully added to My Collection.`,
              "success",
              addButton,
            );
          } else {
            showToast(
              `${set.name} quantity updated. You now own ${updatedSet.quantity} of this set.`,
              "success",
              addButton,
            );
          }
        }
      } catch (error) {
        addButton.textContent = originalButtonText;

        console.error("Unable to add LEGO set: ", error);

        const errorMessage =
          error.name === "TimeoutError"
            ? "Unable to add this set. The request timed out. Please try again."
            : "Unable to add this set right now. Please try again.";

        showToast(errorMessage, "error", addButton);
      } finally {
        addButton.disabled = false;
      }
    });

    cardInfo.appendChild(addButton);
    card.appendChild(cardInfo);

    legoContainer.appendChild(card);
  });
}

// Pagination controls and focus management
function displayPagination(totalResults, focusButton = null) {
  const totalPages = Math.ceil(totalResults / PAGE_SIZE);

  paginationContainer.replaceChildren();

  if (totalPages <= 1) {
    return;
  }

  const previousButton = document.createElement("button");
  previousButton.type = "button";
  previousButton.textContent = "Previous";
  previousButton.disabled = currentPage <= 1;

  paginationContainer.appendChild(previousButton);

  const pageIndicator = document.createElement("span");
  pageIndicator.textContent = `Page ${currentPage} of ${totalPages}`;

  paginationContainer.appendChild(pageIndicator);

  const nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.textContent = "Next";
  nextButton.disabled = currentPage >= totalPages;

  paginationContainer.appendChild(nextButton);

  if (focusButton === "next" && !nextButton.disabled) {
    nextButton.focus({ preventScroll: true });
  } else if (focusButton === "previous" && !previousButton.disabled) {
    previousButton.focus({ preventScroll: true });
  } else if (focusButton === "next" && !previousButton.disabled) {
    previousButton.focus({ preventScroll: true });
  } else if (focusButton === "previous" && !nextButton.disabled) {
    nextButton.focus({ preventScroll: true });
  }

  nextButton.addEventListener("click", function () {
    loadLegoSets(currentSearchTerm, currentPage + 1, "next");

    legoContainer.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });

  previousButton.addEventListener("click", function () {
    loadLegoSets(currentSearchTerm, currentPage - 1, "previous");

    legoContainer.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
}

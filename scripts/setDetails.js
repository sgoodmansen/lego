// ========================================
// Module imports
// ========================================
import { addToCollection, findSetInCollection } from "./collectionStorage.js";
import { showToast } from "./notification.js";
import { setImageWithFallback } from "./imageUtils.js";

// ========================================
// URL parameters and DOM references
// ========================================
const params = new URLSearchParams(window.location.search);
const setNumber = params.get("set")?.trim();
const setSource = params.get("source") ?? "rebrickable";
const fromPage = params.get("from") ?? "explore";

// Find the container where LEGO set details will appear
const detailsContainer = document.querySelector("#set-details-container");
const backLink = document.querySelector("#back-link");

if (fromPage === "collection") {
  backLink.href = "collection.html";
  backLink.textContent = "Back to My Collection";
}

if (!setNumber) {
  detailsContainer.textContent =
    "No LEGO set was selected. Please return to Explore and choose a set.";
} else if (setSource === "manual") {
  getManualSetDetails(setNumber);
} else if (setSource === "legacy") {
  getLegacySetDetails(setNumber);
} else if (setSource === "rebrickable") {
  getSetDetails(setNumber);
} else {
  detailsContainer.textContent = "Invalid LEGO set source.";
}

// ========================================
// Retrieve standardized catalog set information
// ========================================
async function fetchCatalogSet(setNumber) {
  const response = await fetch(
    `/.netlify/functions/getLegoSet?set=${encodeURIComponent(setNumber)}`,
  );

  if (!response.ok) {
    const error = new Error("Unable to retrieve LEGO set details.");

    error.code = "CATALOG_UNAVAILABLE";

    if (response.status === 404) {
      const errorData = await response.json().catch(() => null);

      if (errorData?.error === "LEGO set not found") {
        error.code = "SET_NOT_FOUND";
      }
    }

    throw error;
  }

  const data = await response.json();

  return {
    setNumber: data.set_num,
    name: data.name,
    theme: data.theme_name,
    year: data.year,
    numParts: data.num_parts,
    imageUrl: data.set_img_url,
    source: "rebrickable",
  };
}

// ========================================
// Retrieve and display catalog LEGO set details
// ========================================
async function getSetDetails(setNumber) {
  try {
    const set = await fetchCatalogSet(setNumber);

    renderSetDetails(set);
  } catch (error) {
    console.error("Error retrieving LEGO set: ", error);

    detailsContainer.textContent =
      "Unable to load LEGO set information. Please try again.";
  }
}

// ========================================
// Retrieve manually entered LEGO set details
// ========================================
function getManualSetDetails(setNumber) {
  try {
    const set = findSetInCollection(setNumber);

    if (!set) {
      detailsContainer.textContent =
        "This LEGO set was not found in My Collection.";
      return;
    }

    if (set.source !== "manual") {
      detailsContainer.textContent =
        "This LEGO set is no longer classified as a manually entered set.";
      return;
    }

    renderSetDetails(set);
  } catch (error) {
    console.error("Unable to load manual LEGO set:", error);

    detailsContainer.textContent =
      "Unable to load your manually entered LEGO set. Please try again.";
  }
}

// ========================================
// Retrieve legacy LEGO set details
// ========================================
async function getLegacySetDetails(setNumber) {
  try {
    const savedSet = findSetInCollection(setNumber);

    if (!savedSet) {
      detailsContainer.textContent =
        "This LEGO set was not found in My Collection.";
      return;
    }

    if (savedSet.source !== "legacy") {
      detailsContainer.textContent =
        "This LEGO set is no longer classified as a legacy set.";
      return;
    }

    // Normalize older numeric-only set numbers for catalog lookup
    const catalogSetNumber = /^\d+$/.test(savedSet.setNumber)
      ? `${savedSet.setNumber}-1`
      : savedSet.setNumber;

    let setToDisplay;
    let fallbackMessage = "";

    // Attempt to retrieve catalog information
    try {
      setToDisplay = await fetchCatalogSet(catalogSetNumber);
    } catch (error) {
      console.warn("Legacy catalog lookup unsuccessful:", error);

      // Fall back to saved collection information
      setToDisplay = savedSet;

      fallbackMessage =
        error.code === "SET_NOT_FOUND"
          ? "This set was not found in the Rebrickable catalog. Displaying saved collection information."
          : "Catalog information is currently unavailable. Displaying saved collection information.";
    }

    renderSetDetails(setToDisplay, fallbackMessage, savedSet);
  } catch (error) {
    console.error("Unable to load legacy LEGO set:", error);

    detailsContainer.textContent =
      "Unable to load your legacy LEGO set. Please try again.";
  }
}

// ========================================
// Render LEGO set details
// ========================================
function renderSetDetails(set, fallbackMessage = "", collectionSet = set) {
  const isManualSet = set.source === "manual";
  const isLegacySet = set.source === "legacy";

  // Remove the loading message
  detailsContainer.textContent = "";

  // Create the main card
  const detailsCard = document.createElement("article");
  detailsCard.classList.add("details-card");

  // Create the image container
  const imageContainer = document.createElement("div");
  imageContainer.classList.add("details-image");

  // Create the information container
  const infoContainer = document.createElement("div");
  infoContainer.classList.add("details-info");

  // LEGO SET NAME
  const setName = document.createElement("h2"); // Create a heading for the LEGO set
  setName.textContent = set.name; // Add the set name returned by Rebrickable
  infoContainer.appendChild(setName);

  // Identify manually entered LEGO sets
  if (isManualSet || isLegacySet) {
    const sourceLabel = document.createElement("p");
    sourceLabel.classList.add("set-source-label");

    sourceLabel.textContent = isManualSet
      ? "Manually Entered Set"
      : "Legacy Collection Set";

    infoContainer.appendChild(sourceLabel);
  }

  if (fallbackMessage) {
    const fallbackNotice = document.createElement("p");
    fallbackNotice.classList.add("catalog-fallback-message");
    fallbackNotice.textContent = fallbackMessage;
    infoContainer.appendChild(fallbackNotice);
  }

  // LEGO SET IMAGE
  const setImage = document.createElement("img");

  setImage.fetchPriority = "high";

  setImageWithFallback(setImage, set.imageUrl, set.name, 600);

  setImage.classList.add("set-image");
  imageContainer.appendChild(setImage);

  // LEGO SET NUMBER
  const setNumberText = document.createElement("p");
  setNumberText.textContent = `Set Number: ${set.setNumber}`;
  infoContainer.appendChild(setNumberText);

  // LEGO SET RELEASE YEAR
  const setYear = document.createElement("p");
  setYear.textContent = `Release Year: ${set.year ?? "Not provided"}`;
  infoContainer.appendChild(setYear);

  // LEGO SET PIECE COUNT
  const setPieces = document.createElement("p");
  setPieces.textContent = `Pieces: ${set.numParts?.toLocaleString() ?? "Not provided"}`;
  infoContainer.appendChild(setPieces);

  // LEGO SET THEME NAME
  const setTheme = document.createElement("p");
  setTheme.textContent = `Theme: ${set.theme}`;
  infoContainer.appendChild(setTheme);

  // LEGO BUILDING INSTRUCTIONS
  // Display building instructions for non-manual sets
  if (set.source === "rebrickable") {
    const legoNumber = set.setNumber.split("-")[0];

    const instructionsLink = document.createElement("a");
    instructionsLink.href = `https://www.lego.com/en-us/service/building-instructions/${encodeURIComponent(legoNumber)}`;

    instructionsLink.textContent = "Find Building Instructions — LEGO.com ↗";
    instructionsLink.setAttribute(
      "aria-label",
      "Find Building Instructions on LEGO.com (opens in a new tab)",
    );
    instructionsLink.target = "_blank";
    instructionsLink.rel = "noopener noreferrer";

    infoContainer.appendChild(instructionsLink);
  }

  // Check whether the LEGO set is already in My Collection
  let existingSet;
  let collectionAvailable = true;

  try {
    existingSet = findSetInCollection(collectionSet.setNumber);
  } catch (error) {
    collectionAvailable = false;

    console.error("Unable to load LEGO collection:", error);
  }

  // Create the collection status message
  const collectionStatus = document.createElement("p");
  collectionStatus.classList.add("collection-status");

  if (existingSet) {
    collectionStatus.textContent = `In My Collection · Qty: ${existingSet.quantity}`;

    infoContainer.appendChild(collectionStatus);
  }

  // Create the Add to My Collection button
  const addButton = document.createElement("button");
  addButton.type = "button";
  addButton.textContent = existingSet ? "Add Another" : "Add to My Collection";
  addButton.classList.add("add-collection-btn");
  infoContainer.appendChild(addButton);

  if (!collectionAvailable) {
    addButton.disabled = true;

    const collectionError = document.createElement("p");
    collectionError.textContent =
      "My Collection is currently unavailable. Your saved data has not been changed.";

    infoContainer.appendChild(collectionError);

    showToast("Unable to load your LEGO collection.", "error");
  }

  // Add the image and information sections to the card
  detailsCard.appendChild(imageContainer);
  detailsCard.appendChild(infoContainer);

  // Add the completed card to the webpage
  detailsContainer.appendChild(detailsCard);

  addButton.addEventListener("click", function () {
    try {
      const selectedSet = {
        ...collectionSet,
        quantity: 1,
      };

      addToCollection(selectedSet);

      const updatedSet = findSetInCollection(collectionSet.setNumber);

      if (updatedSet) {
        collectionStatus.textContent = `In My Collection · Qty: ${updatedSet.quantity}`;

        if (!collectionStatus.isConnected) {
          infoContainer.insertBefore(collectionStatus, addButton);
        }

        addButton.textContent = "Add Another";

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
      console.error("Unable to add LEGO set:", error);

      showToast(
        "Unable to add this set right now. Please try again.",
        "error",
        addButton,
      );
    }
  });
}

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

// Find the container where LEGO set details will appear
const detailsContainer = document.querySelector("#set-details-container");

if (!setNumber) {
    detailsContainer.textContent =
        "No LEGO set was selected. Please return to Explore and choose a set.";
} else {
    getSetDetails(setNumber);
}

if (!setNumber || !setNumber.trim()) {
    detailsContainer.textContent = "No LEGO set was selected. Please return to Explore and choose a set.";    
} else {
    getSetDetails(setNumber.trim());
}

// ========================================
// Retrieve and display LEGO set details
// ========================================
async function getSetDetails(setNumber) {
    try {
        // Retrieve LEGO set information from the API
        const response = await fetch(
            `/.netlify/functions/getLegoSet?set=${encodeURIComponent(setNumber)}`
        );

        if (!response.ok) {
            throw new Error("Unable to retrieve LEGO set details.");
        }

        const data = await response.json();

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
        setName.textContent = data.name; // Add the set name returned by Rebrickable
        infoContainer.appendChild(setName); 

        // LEGO SET IMAGE
        const setImage = document.createElement("img");

        setImageWithFallback(setImage, data.set_img_url, data.name);

        setImage.classList.add("set-image");
        imageContainer.appendChild(setImage); 

        // LEGO SET NUMBER
        const setNumberText = document.createElement("p");
        setNumberText.textContent = `Set Number: ${data.set_num}`;
        infoContainer.appendChild(setNumberText);

        // LEGO SET RELEASE YEAR
        const setYear = document.createElement("p");
        setYear.textContent = `Release Year: ${data.year}`;
        infoContainer.appendChild(setYear);

        // LEGO SET PIECE COUNT
        const setPieces = document.createElement("p");
        setPieces.textContent = `Pieces: ${data.num_parts.toLocaleString()}`;
        infoContainer.appendChild(setPieces);

        // LEGO SET THEME NAME
        const setTheme = document.createElement("p");
        setTheme.textContent = `Theme: ${data.theme_name}`;
        infoContainer.appendChild(setTheme);

         // LEGO BUILDING INSTRUCTIONS
        const legoNumber = data.set_num.split("-")[0];

        const instructionsLink = document.createElement("a");
        instructionsLink.href = `https://www.lego.com/en-us/service/building-instructions/${encodeURIComponent(legoNumber)}`;

        instructionsLink.textContent = "Find Building Instructions — LEGO.com ↗";
        instructionsLink.setAttribute("aria-label", "Find Building Instructions on LEGO.com (opens in a new tab)");
        instructionsLink.target = "_blank";
        instructionsLink.rel = "noopener noreferrer";

        infoContainer.appendChild(instructionsLink);

        // Check whether the LEGO set is already in My Collection
        let existingSet;
        let collectionAvailable = true;

        try {
            existingSet = findSetInCollection(data.set_num);
        } catch (error) {
            collectionAvailable = false;

            console.error("Unable to load LEGO collection:", error);
        }

        // Create the collection status message
        const collectionStatus = document.createElement("p");
        collectionStatus.classList.add("collection-status");

        if (existingSet) {
            collectionStatus.textContent = 
            `In My Collection · Qty: ${existingSet.quantity}`;

            infoContainer.appendChild(collectionStatus);
        }

        // Create the Add to My Collection button
        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.textContent = existingSet
            ? "Add Another"
            : "Add to My Collection";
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

        addButton.addEventListener("click", function() {
            try {
                const selectedSet = {
                    setNumber: data.set_num,
                    name: data.name,
                    theme: data.theme_name,
                    imageUrl: data.set_img_url,
                    quantity: 1
                };

                addToCollection(selectedSet);

                const updatedSet = findSetInCollection(data.set_num);

                if (updatedSet) {
                    collectionStatus.textContent = 
                        `In My Collection · Qty: ${updatedSet.quantity}`;

                    if (!collectionStatus.isConnected) {
                        infoContainer.insertBefore(collectionStatus, addButton);
                    }

                    addButton.textContent = "Add Another";

                    if (updatedSet.quantity === 1) {
                        showToast(
                            `${data.name} successfully added to My Collection.`,
                            "success",
                            addButton
                        );
                    } else {
                        showToast(
                            `${data.name} quantity updated. You now own ${updatedSet.quantity} of this set.`,
                            "success",
                            addButton
                        );
                    }
                }
            } catch (error) {
                console.error("Unable to add LEGO set:", error);

                showToast(
                    "Unable to add this set right now. Please try again.",
                    "error",
                    addButton
                );
            }
        });
    } catch (error) {
        console.error("Error retrieving LEGO set: ", error);

        detailsContainer.textContent = "Unable to load LEGO set information. Please try again.";
    }
}
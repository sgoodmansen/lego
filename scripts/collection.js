// ========================================
// Module imports
// ========================================
import { getCollection, saveCollection, addToCollection, findSetInCollection } from "./collectionStorage.js";
import { showToast } from "./notification.js";

// ========================================
// Collection state and DOM references
// ========================================
let myCollection = [];

const collectionList = document.querySelector("#collection-list");

let setToRemove = null;

const removeDialog = document.querySelector("#remove-set-dialog");
const cancelRemoveButton = document.querySelector("#cancel-remove-btn");
const confirmRemoveButton = document.querySelector("#confirm-remove-btn");

// ========================================
// Keyboard focus management
// ========================================
function restoreCollectionFocus(setNumber, buttonSelector) {
    const card = collectionList.querySelector(
        `[data-set-number="${CSS.escape(String(setNumber))}"]`
    );

    const button = card?.querySelector(buttonSelector);

    if (button) {
        button.focus();
    }

    return button;
}

// ========================================
// Collection rendering
// ========================================
function displayCollection() {
    collectionList.replaceChildren();

    if (myCollection.length === 0) {
        const emptyCollection = document.createElement("h3");
        emptyCollection.textContent = "No LEGO Sets Collected";
        collectionList.appendChild(emptyCollection);
        return;
    }

    myCollection.forEach(function(set){
        const card = document.createElement("article");

        card.classList.add("collection-card");
        card.dataset.setNumber = set.setNumber;

            const cardImage = document.createElement("img");
            cardImage.classList.add("collection-image");

            if (set.imageUrl) {
                cardImage.src = set.imageUrl;
                cardImage.alt = `LEGO set: ${set.name}`;
            } else {
                cardImage.src = "images/lego-placeholder.svg";
                cardImage.alt = "LEGO set image unavailable"
            }

            const cardName = document.createElement("h3");
            const nameLink = document.createElement("a");
            nameLink.href = `set-details.html?set=${encodeURIComponent(set.setNumber)}`;
            nameLink.textContent = set.name;

            cardName.appendChild(nameLink);

            const cardNumber = document.createElement("p");
            cardNumber.textContent = `Set Number: ${set.setNumber}`;

            const cardTheme = document.createElement("p");
            cardTheme.textContent = `Theme: ${set.theme}`;

            const cardQuantity = document.createElement("p");
            cardQuantity.textContent = `Quantity: ${set.quantity}`;

            const addButton = document.createElement("button");
            addButton.type = "button";
            addButton.textContent = "Add Another";
            addButton.classList.add("button", "add-another-btn");

            addButton.addEventListener("click", function() {
                try {
                    addToCollection({
                        ...set, 
                        quantity: 1 
                    });
                
                    myCollection = getCollection();

                    const updatedSet = myCollection.find(function(item) {
                        return String(item.setNumber) === String(set.setNumber);
                    });

                    displayCollection();

                    const focusButton = restoreCollectionFocus(set.setNumber, ".add-another-btn");

                    if (updatedSet) {
                        showToast(
                            `${updatedSet.name} quantity updated. You now own ${updatedSet.quantity} of this set.`,
                            "success",
                            focusButton ?? showAddSetFormButton
                        );
                    }
                } catch (error) {
                    console.error("Unable to update collection:", error);

                    showToast(
                        `Unable to add another copy of ${set.name}. Please try again.`,
                        "error",
                        addButton
                    );
                }
            });

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.textContent = set.quantity > 1 ? "Remove One" : "Remove Set";
            removeButton.classList.add("remove-set-btn");

            removeButton.addEventListener("click", function() {
                if (set.quantity > 1) {
                    const updatedQuantity = set.quantity - 1;

                    const updatedCollection = myCollection.map(function(item) {
                        if(String(item.setNumber) === String(set.setNumber)) {
                            return {
                                ...item,
                                quantity: updatedQuantity
                            };
                        }

                        return item;
                    });

                    try {
                        saveCollection(updatedCollection); // Save collection to localStorage
                        } catch (error) {
                        console.error("Unable to remove LEGO set copy:", error);

                        showToast(
                            `Unable to remove a copy of ${set.name}. Please try again.`,
                            "error",
                            removeButton
                        );

                        return;
                    }

                    myCollection = updatedCollection;

                    displayCollection();

                    const focusButton = restoreCollectionFocus(
                        set.setNumber,
                        ".remove-set-btn"
                    );

                    showToast(
                        `One copy of ${set.name} removed. You now own ${updatedQuantity} of this set.`,
                        "success",
                        focusButton ?? showAddSetFormButton
                    );
                } else { 
                    setToRemove = set;
                    removeDialog.showModal();
                }    
            });
            
            card.appendChild(cardImage);
            card.appendChild(cardName);
            card.appendChild(cardNumber);
            card.appendChild(cardTheme);
            card.appendChild(cardQuantity);

            const buttonContainer = document.createElement("div");
            buttonContainer.classList.add("collection-actions");
            buttonContainer.appendChild(addButton);
            buttonContainer.appendChild(removeButton);
            
            card.appendChild(buttonContainer);

        collectionList.appendChild(card);
        
    })
}

// ========================================
// Manual entry form
// ========================================
const showAddSetFormButton = document.querySelector("#show-add-set-form-btn");
const cancelSetButton = document.querySelector("#cancel-set-btn");
const addSetForm = document.querySelector("#add-set-form");

showAddSetFormButton.addEventListener("click", function() {
    addSetForm.hidden = false;
    setNumberInput.focus();
});

cancelSetButton.addEventListener("click", function() {
    addSetForm.reset();
    addSetForm.hidden = true;
    showAddSetFormButton.focus();
});

// Form validation
const setNumberInput = document.querySelector("#set-number");
const setNameInput = document.querySelector("#set-name");
const setThemeInput = document.querySelector("#set-theme");
const setQuantityInput = document.querySelector("#set-quantity");

setNumberInput.addEventListener("input", function() {
    setNumberInput.setCustomValidity("");
});

setNameInput.addEventListener("input", function() {
    setNameInput.setCustomValidity("");
});

setThemeInput.addEventListener("input", function() {
    setThemeInput.setCustomValidity("");
});

// Manual set submission
addSetForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const setNumber = setNumberInput.value.trim();
    const setName = setNameInput.value.trim();
    const setTheme = setThemeInput.value.trim();
    const setQuantity = Number(setQuantityInput.value);

    if (setNumber === "") {
        setNumberInput.setCustomValidity("Please enter a valid LEGO set number");
        setNumberInput.reportValidity();
        return;
    }

    if (setName === "") {
        setNameInput.setCustomValidity("Please enter a valid LEGO set name");
        setNameInput.reportValidity();
        return;
    }

    if (setTheme === "") {
        setThemeInput.setCustomValidity("Please enter a valid LEGO theme");
        setThemeInput.reportValidity();
        return;
    }

    setNumberInput.setCustomValidity("");
    setNameInput.setCustomValidity("");
    setThemeInput.setCustomValidity("");

    if (!Number.isInteger(setQuantity) || setQuantity < 1) {
        return;
    }

    const newSet = {
        setNumber: setNumber,
        name: setName,
        theme: setTheme,
        quantity: setQuantity
    };

    try {
        const existingSet = findSetInCollection(setNumber);

        addToCollection(newSet);
        myCollection = getCollection();

        const updatedSet = findSetInCollection(setNumber);

        displayCollection();
        addSetForm.reset();
        addSetForm.hidden = true;
        showAddSetFormButton.focus();

        if (updatedSet) {
            if (!existingSet) {
                showToast(
                    `${updatedSet.name} successfully added to My Collection. Quantity: ${updatedSet.quantity}.`,
                    "success",
                    showAddSetFormButton
                );
            } else {
                showToast(
                    `${updatedSet.name} quantity updated. You now own ${updatedSet.quantity} of this set.`,
                    "success",
                    showAddSetFormButton
                );
            }
        }
    } catch (error){
        console.error("Unable to save LEGO set:", error);

        showToast(
            `Unable to save ${setName} to My Collection. Please try again.`,
            "error"
        );
    }
});

// ========================================
// Remove set confirmation dialog
// ========================================
cancelRemoveButton.addEventListener("click", function() {
    removeDialog.close();
})

confirmRemoveButton.addEventListener("click", function() {
    // Check if set was selected
    if (setToRemove === null) {
        return;
    }

    // Find the selected set
    const index = myCollection.findIndex(function(item) {
        return String(item.setNumber) === String(setToRemove.setNumber);
    });

    if (index !== -1) {
        const removedSetName = myCollection[index].name;
        const removedSetNumber = myCollection[index].setNumber;

        const updatedCollection = myCollection.filter(function(item) {
            return String(item.setNumber) !== String(removedSetNumber);
        });

        try {
            saveCollection(updatedCollection);
        } catch (error) {
            console.error("Unable to remove LEGO set:", error);

            setToRemove = null;
            removeDialog.close();

            const focusButton = restoreCollectionFocus(
                removedSetNumber,
                ".remove-set-btn"
            );

            showToast(
                `Unable to remove ${removedSetName} from My Collection. Please try again.`,
                "error",
                focusButton ?? showAddSetFormButton
            );

            return;
        }

        myCollection = updatedCollection;

        // Identify the next or previous set
        const nextSet =
            myCollection[index] ?? myCollection[index - 1];

        setToRemove = null;
        removeDialog.close();
        displayCollection();

        let focusButton;

        if (nextSet) {
            focusButton = restoreCollectionFocus(
                nextSet.setNumber,
                ".remove-set-btn"
            );
        }

        if (!focusButton) {
            focusButton = showAddSetFormButton;
            focusButton.focus();
        }

        showToast(
            `${removedSetName} removed from My Collection.`,
            "success",
            focusButton
        );
    } else {
        setToRemove = null;
        removeDialog.close();
    }
});

removeDialog.addEventListener("close", function() {
    setToRemove = null;
});

// ========================================
// Collection initialization
// ========================================
function initializeCollection() {
    try {
        myCollection = getCollection();
        displayCollection();
    } catch (error) {
        console.error("Unable to load LEGO collection:", error);

        collectionList.replaceChildren();

        const errorMessage = document.createElement("p");
        errorMessage.textContent =
            "Unable to load your LEGO collection. Your saved data has not been changed.";

        collectionList.appendChild(errorMessage);

        showAddSetFormButton.disabled = true;
        addSetForm.hidden = true;

        showToast(
            "Unable to load your LEGO collection.",
            "error"
        );
    }
}

initializeCollection();
// ========================================
// Reusable manual set form
// ========================================

export function initializeManualSetForm({ onAdd, onEdit } = {}) {
  // Modal creation
  const manualSetDialog = document.createElement("dialog");

  manualSetDialog.id = "manual-set-dialog";

  manualSetDialog.setAttribute("aria-labelledby", "manual-form-heading");

  manualSetDialog.innerHTML = `
    <form id="add-set-form">
        <h2 id="manual-form-heading">Add Set Manually</h2>

        <div>
        <label for="set-number">Set Number</label>
        <input type="text" id="set-number" name="setNumber" required />
        </div>

        <div>
        <label for="set-name">Set Name</label>
        <input type="text" id="set-name" name="setName" required />
        </div>

        <div>
        <label for="set-theme">Theme</label>
        <input type="text" id="set-theme" name="setTheme" required />
        </div>

        <div>
        <label for="set-year">Release Year (optional)</label>
        <input
            type="number"
            id="set-year"
            name="setYear"
            min="1932"
            step="1"
        />
        </div>

        <div>
        <label for="set-pieces">Number of Pieces (optional)</label>
        <input
            type="number"
            id="set-pieces"
            name="setPieces"
            min="0"
            step="1"
        />
        </div>

        <div>
        <label for="set-quantity">Quantity</label>
        <input
            type="number"
            id="set-quantity"
            name="setQuantity"
            min="1"
            value="1"
            required
        />
        </div>

        <div
            id="manual-form-error"
            class="manual-form-error"
            role="alert"
            aria-atomic="true"
        ></div>

        <div class="form-actions">
        <button type="submit" id="save-set-btn">Save Set</button>
        <button type="button" id="cancel-set-btn">Cancel</button>
        </div>
    </form>
    `;

  document.body.appendChild(manualSetDialog);

  // Form state and DOM references
  let formMode = "add";
  let editingSetNumber = null;

  const cancelSetButton = manualSetDialog.querySelector("#cancel-set-btn");
  const addSetForm = manualSetDialog.querySelector("#add-set-form");
  const manualFormHeading = manualSetDialog.querySelector(
    "#manual-form-heading",
  );
  const saveSetButton = manualSetDialog.querySelector("#save-set-btn");
  const manualFormError = manualSetDialog.querySelector("#manual-form-error");
  const setNumberInput = manualSetDialog.querySelector("#set-number");
  const setNameInput = manualSetDialog.querySelector("#set-name");
  const setThemeInput = manualSetDialog.querySelector("#set-theme");
  const setYearInput = manualSetDialog.querySelector("#set-year");
  const setPiecesInput = manualSetDialog.querySelector("#set-pieces");
  const setQuantityInput = manualSetDialog.querySelector("#set-quantity");

  // Form validation
  const maxReleaseYear = new Date().getFullYear() + 1;
  setYearInput.max = String(maxReleaseYear);

  const formInputs = [
    setNumberInput,
    setNameInput,
    setThemeInput,
    setYearInput,
    setPiecesInput,
    setQuantityInput,
  ];

  function showFormError(message) {
    manualFormError.textContent = message;
  }

  function clearFormError() {
    manualFormError.textContent = "";
  }

  function resetManualSetForm() {
    addSetForm.reset();

    clearFormError();

    formInputs.forEach(function (input) {
      input.setCustomValidity("");
    });
  }

  formInputs.forEach(function (input) {
    input.addEventListener("input", function () {
      input.setCustomValidity("");
    });
  });

  // Form mode management
  function setManualFormMode(mode, setNumber = null) {
    formMode = mode;
    editingSetNumber = mode === "edit" ? setNumber : null;

    manualFormHeading.textContent =
      mode === "edit" ? "Edit Set" : "Add Set Manually";

    saveSetButton.textContent = mode === "edit" ? "Save Changes" : "Save Set";
  }

  setManualFormMode("add");

  // Modal opening and closing
  function openAddModal() {
    resetManualSetForm();
    setManualFormMode("add");
    manualSetDialog.showModal();
    setNumberInput.focus();
  }

  function openEditModal(set) {
    resetManualSetForm();
    setManualFormMode("edit", set.setNumber);

    setNumberInput.value = set.setNumber;
    setNameInput.value = set.name;
    setThemeInput.value = set.theme;
    setYearInput.value = set.year ?? "";
    setPiecesInput.value = set.numParts ?? "";
    setQuantityInput.value = set.quantity;

    manualSetDialog.showModal();
    setNumberInput.focus();
  }

  function closeModal() {
    manualSetDialog.close();
  }

  cancelSetButton.addEventListener("click", closeModal);

  manualSetDialog.addEventListener("close", function () {
    resetManualSetForm();
    setManualFormMode("add");
  });

  // Form submission
  addSetForm.addEventListener("submit", function (event) {
    event.preventDefault();
    clearFormError();

    const setNumber = setNumberInput.value.trim();
    const setName = setNameInput.value.trim();
    const setTheme = setThemeInput.value.trim();

    const setYear =
      setYearInput.value === "" ? null : Number(setYearInput.value);

    const setPieces =
      setPiecesInput.value === "" ? null : Number(setPiecesInput.value);

    const setQuantity = Number(setQuantityInput.value);

    // Validate required text fields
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

    // Validate numeric fields
    if (
      setYear !== null &&
      (!Number.isSafeInteger(setYear) ||
        setYear < 1932 ||
        setYear > maxReleaseYear)
    ) {
      setYearInput.setCustomValidity(
        `Please enter a whole year between 1932 and ${maxReleaseYear}.`,
      );
      setYearInput.reportValidity();
      return;
    }

    if (
      setPieces !== null &&
      (!Number.isSafeInteger(setPieces) || setPieces < 0)
    ) {
      setPiecesInput.setCustomValidity(
        "Please enter a valid whole number of pieces greater than or equal to zero.",
      );
      setPiecesInput.reportValidity();
      return;
    }

    setYearInput.setCustomValidity("");
    setPiecesInput.setCustomValidity("");

    if (!Number.isSafeInteger(setQuantity) || setQuantity < 1) {
      setQuantityInput.setCustomValidity(
        "Please enter a valid whole number greater than or equal to one.",
      );
      setQuantityInput.reportValidity();
      return;
    }

    setQuantityInput.setCustomValidity("");

    // Construct the LEGO set object
    const newSet = {
      setNumber: setNumber,
      name: setName,
      theme: setTheme,
      year: setYear,
      numParts: setPieces,
      quantity: setQuantity,
      source: "manual",
    };

    // Execute the appropriate submission callback
    let submissionSuccessful = false;

    if (formMode === "edit") {
      if (typeof onEdit === "function") {
        submissionSuccessful = onEdit(editingSetNumber, newSet);
      }
    } else {
      if (typeof onAdd === "function") {
        submissionSuccessful = onAdd(newSet);
      }
    }

    // Close the modal only after a successful submission
    if (submissionSuccessful === true) {
      closeModal();
    } else {
      showFormError(
        `Unable to save ${newSet.name} to My Collection. Please try again.`,
      );
    }
  });

  // Public methods
  return {
    openAddModal,
    openEditModal,
    closeModal,
  };
}

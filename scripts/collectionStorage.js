// Retrieve the saved LEGO collection from localStorage.
// If a collection exists, convert the JSON string into a JavaScript array. Then return the array.
// If no collection exists, return an empty array.
export function getCollection() {
  const savedCollection = localStorage.getItem("legoCollection");

  if (savedCollection === null) {
    return [];
  }

  const collection = JSON.parse(savedCollection);

  if (!Array.isArray(collection)) {
    throw new Error("Stored LEGO collection is not a valid array.");
  }

  return collection.map(function (set) {
    return {
      ...set,
      year: set.year ?? null,
      numParts: set.numParts ?? null,
      source: set.source ?? "legacy",
      notes: set.notes ?? "",
    };
  });
}

//Save the entire LEGO collection to localStorage
// Convert the JavaScript array into a JSON string before storing it.
export function saveCollection(collection) {
  localStorage.setItem("legoCollection", JSON.stringify(collection));
}

// accepts a LEGO set number and converts it to a consistent format for comparison
function normalizeSetNumber(setNumber) {
  const number = String(setNumber).trim();

  return /^\d+$/.test(number) ? `${number}-1` : number;
}

export function findSetInCollection(setNumber) {
  const collection = getCollection();

  return collection.find(function (item) {
    return normalizeSetNumber(item.setNumber) === normalizeSetNumber(setNumber);
  });
}

// Add a LEGO set to the saved collection
// Increase quantity if already exists.
export function addToCollection(set) {
  const collection = getCollection(); //retrieve collection from localStorage
  const quantityToAdd = set.quantity ?? 1; //increase quantity by stored value or 1 if value is null

  //search for matching set inside collection
  const existingSet = collection.find(function (item) {
    return (
      normalizeSetNumber(item.setNumber) === normalizeSetNumber(set.setNumber)
    );
  });

  if (existingSet) {
    existingSet.quantity += quantityToAdd;

    // add an image if the existing entry doesn't have one
    if (!existingSet.imageUrl && set.imageUrl) {
      existingSet.imageUrl = set.imageUrl;
    }
  } else {
    const newSet = {
      setNumber: set.setNumber,
      name: set.name,
      theme: set.theme,
      year: set.year ?? null,
      numParts: set.numParts ?? null,
      imageUrl: set.imageUrl || null,
      quantity: quantityToAdd,
      source: set.source ?? "legacy",
      notes: set.notes ?? "",
    };
    collection.push(newSet); //Add newSet to end of the collection array
  }

  saveCollection(collection); //Save collection to localStorage
}

// Update an existing LEGO set in the saved collection
export function updateSetInCollection(originalSetNumber, updatedSet) {
  const collection = getCollection();

  const existingSetIndex = collection.findIndex(function (item) {
    return (
      normalizeSetNumber(item.setNumber) ===
      normalizeSetNumber(originalSetNumber)
    );
  });

  if (existingSetIndex === -1) {
    throw new Error("LEGO set was not found in My Collection.");
  }

  const existingSet = collection[existingSetIndex];

  if (existingSet.source !== "manual") {
    throw new Error("Only manually added LEGO sets can be edited.");
  }

  const duplicateSet = collection.some(function (item, index) {
    return (
      index !== existingSetIndex &&
      normalizeSetNumber(item.setNumber) ===
        normalizeSetNumber(updatedSet.setNumber)
    );
  });

  if (duplicateSet) {
    throw new Error(
      "A LEGO set with this set number already exists in My Collection.",
    );
  }

  const setNumberChanged =
    normalizeSetNumber(existingSet.setNumber) !==
    normalizeSetNumber(updatedSet.setNumber);

  const editedSet = {
    ...existingSet,
    setNumber: updatedSet.setNumber,
    name: updatedSet.name,
    theme: updatedSet.theme,
    year: updatedSet.year,
    numParts: updatedSet.numParts,
    quantity: updatedSet.quantity,
    imageUrl: setNumberChanged ? null : existingSet.imageUrl,
  };

  const updatedCollection = collection.map(function (item, index) {
    return index === existingSetIndex ? editedSet : item;
  });

  saveCollection(updatedCollection);

  return editedSet;
}

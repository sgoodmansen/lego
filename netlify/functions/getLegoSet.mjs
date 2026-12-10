const API_TIMEOUT_MS = 10000;

// Retrieve LEGO set information from the Rebrickable API.
export default async function handler(request) {
  // Create a shared timeout for both API requests.
  const signal = AbortSignal.timeout(API_TIMEOUT_MS);

  try {
    // Retrieve the API key from Netlify's environment variables.
    const apiKey = process.env.REBRICKABLE_API_KEY;

    if (!apiKey) {
      throw new Error("Rebrickable API key is missing.");
    }

    // Read the requested LEGO set number from the URL.
    const requestUrl = new URL(request.url);
    const setNumber = requestUrl.searchParams.get("set");

    // check whether a LEGO set number was provided.
    if (!setNumber) {
      return Response.json(
        { error: "A LEGO set number is required." },
        { status: 400 },
      );
    }

    // Request the LEGO set details
    const url = `https://rebrickable.com/api/v3/lego/sets/${encodeURIComponent(setNumber)}/`;

    const response = await fetch(url, {
      headers: {
        Authorization: `key ${apiKey}`,
      },
      signal,
    });

    //Check whether the requested LEGO set exists.
    if (response.status === 404) {
      return Response.json({ error: "LEGO set not found" }, { status: 404 });
    }

    // Check whether Rebrickable returned a successful response.
    if (!response.ok) {
      throw new Error(`Rebrickable API error: ${response.status}`);
    }

    // Convert the JSON response into a JavaScript object.
    const data = await response.json();

    // Return the theme associated with this LEGO set
    const themeUrl = `https://rebrickable.com/api/v3/lego/themes/${data.theme_id}`;
    const themeResponse = await fetch(themeUrl, {
      headers: {
        Authorization: `key ${apiKey}`,
      },
      signal,
    });

    if (!themeResponse.ok) {
      throw new Error(`Rebrickable theme API error: ${themeResponse.status}`);
    }

    const themeData = await themeResponse.json();

    // Add theme name to set data information
    data.theme_name = themeData.name;

    // Return the LEGO set information to the browser.
    return Response.json(data);
  } catch (error) {
    if (signal.aborted && signal.reason?.name === "TimeoutError") {
      console.error("Rebrickable set details request timed out.");

      return Response.json(
        { error: "LEGO set information request timed out. Please try again." },
        { status: 504 },
      );
    }

    console.error("LEGO API error:", error.message);

    return Response.json(
      { error: "Unable to retrieve LEGO set information." },
      { status: 500 },
    );
  }
}

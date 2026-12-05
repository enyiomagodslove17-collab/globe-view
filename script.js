
/* =====================================
   GLOBE VIEW - COUNTRY EXPLORER
===================================== */

const API_BASE_URL = "https://api.restcountries.com/countries/v5";

// The API_KEY variable comes from config.js.
const API_TOKEN = typeof API_KEY !== "undefined" ? API_KEY : "";

const FAVOURITES_KEY = "globeViewFavourites";


// =====================================
// GET HTML ELEMENTS
// =====================================

const searchInput = document.getElementById("search-input");
const regionFilter = document.getElementById("region-filter");
const sortSelect = document.getElementById("sort-select");

const countriesContainer = document.getElementById("countries-container");
const countryCount = document.getElementById("country-count");

const loadingMessage = document.getElementById("loading-message");
const errorMessage = document.getElementById("error-message");
const noResult = document.getElementById("no-result");

const detailsContainer = document.getElementById("details-container");
const detailsSection = document.getElementById("country-details");

const favouritesContainer = document.getElementById("favourites-container");
const emptyFavourites = document.getElementById("empty-favourites");


// =====================================
// VARIABLES
// =====================================

let searchTimer;
let currentRequest = 0;


// =====================================
// INITIAL WEBSITE DISPLAY
// =====================================

countriesContainer.innerHTML = "";
countryCount.textContent = "";

loadingMessage.textContent = "";
errorMessage.textContent = "";
noResult.textContent = "";

detailsSection.style.display = "none";


// =====================================
// GET COUNTRY INFORMATION
// =====================================

function getCountryName(country) {
    return country.names?.common || "Unknown country";
}


function getCountryCode(country) {
    return (
        country.codes?.alpha_3 ||
        country.codes?.alpha_2 ||
        getCountryName(country)
    );
}


function getFlag(country) {
    return country.flag?.url_svg ||
        country.flag?.url_png ||
        "";
}


// =====================================
// GET FAVOURITES FROM LOCAL STORAGE
// =====================================

function getFavourites() {
    try {
        return JSON.parse(localStorage.getItem(FAVOURITES_KEY)) || [];
    } catch (error) {
        return [];
    }
}


function saveFavourites(favourites) {
    localStorage.setItem(
        FAVOURITES_KEY,
        JSON.stringify(favourites)
    );
}


// =====================================
// FETCH COUNTRIES FROM API
// =====================================

async function fetchCountries(searchTerm = "", region = "") {

    if (!API_TOKEN) {
        throw new Error(
            "API key not found. Check your config.js file."
        );
    }

    let allCountries = [];
    let offset = 0;
    const limit = 100;
    let hasMore = true;

    while (hasMore) {

        const parameters = new URLSearchParams();

        parameters.set("limit", limit);
        parameters.set("offset", offset);

        if (searchTerm) {
            parameters.set("names.common", searchTerm);
        }

        if (region) {
            parameters.set("region", region);
        }

        const response = await fetch(
            `${API_BASE_URL}?${parameters.toString()}`,
            {
                headers: {
                    "Authorization": `Bearer ${API_TOKEN}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            const message =
                result.errors?.[0]?.message ||
                "Unable to retrieve country information.";

            throw new Error(message);
        }

        const countries = result.data?.objects || [];

        allCountries = allCountries.concat(countries);

        const metadata = result.data?.meta;

        hasMore = metadata?.more === true;

        offset += countries.length;

        if (countries.length === 0) {
            hasMore = false;
        }
    }

    return allCountries;
}


// =====================================
// DISPLAY COUNTRY CARDS
// =====================================

function createCountryCard(country, isFavourite = false) {

    const card = document.createElement("div");
    card.className = "card";

    const flag = document.createElement("img");

    flag.src = getFlag(country);
    flag.alt = `${getCountryName(country)} flag`;

    const name = document.createElement("h3");
    name.textContent = getCountryName(country);

    const capital = country.capitals?.[0]?.name || "Not available";

    const capitalText = document.createElement("p");
    capitalText.textContent = `Capital: ${capital}`;

    const regionText = document.createElement("p");
    regionText.textContent = `Region: ${country.region || "Not available"}`;

    const populationText = document.createElement("p");
    populationText.textContent =
        `Population: ${
            typeof country.population === "number"
                ? country.population.toLocaleString()
                : "Not available"
        }`;

    const detailsButton = document.createElement("button");
    detailsButton.textContent = "View Details";

    detailsButton.addEventListener("click", function () {
        showCountryDetails(country);
    });

    const favouriteButton = document.createElement("button");
    favouriteButton.className = "favorite-btn";

    function updateFavouriteButton() {

        const favourites = getFavourites();

        const alreadySaved = favourites.some(function (item) {
            return getCountryCode(item) === getCountryCode(country);
        });

        favouriteButton.textContent = alreadySaved ? "♥" : "♡";

        favouriteButton.setAttribute(
            "aria-label",
            alreadySaved ? "Remove from favourites" : "Add to favourites"
        );
    }

    updateFavouriteButton();

    favouriteButton.addEventListener("click", function () {
        toggleFavourite(country);
        updateFavouriteButton();
    });

    card.append(
        flag,
        name,
        capitalText,
        regionText,
        populationText,
        detailsButton,
        favouriteButton
    );

    return card;
}


// =====================================
// DISPLAY COUNTRIES
// =====================================

function displayCountries(countries) {

    countriesContainer.innerHTML = "";

    if (countries.length === 0) {

        countryCount.textContent = "0 countries found.";

        noResult.textContent =
            "No countries found. Try another search.";

        return;
    }

    noResult.textContent = "";

    countryCount.textContent =
        `${countries.length} countries found.`;

    countries.forEach(function (country) {

        const card = createCountryCard(country);

        countriesContainer.appendChild(card);

    });
}


// =====================================
// SEARCH, REGION FILTER AND SORTING
// =====================================

async function updateCountries() {

    const searchTerm = searchInput.value.trim();
    const selectedRegion = regionFilter.value;
    const selectedSort = sortSelect.value;

    // Keep the page empty until the visitor chooses something.

    if (!searchTerm && !selectedRegion && !selectedSort) {

        countriesContainer.innerHTML = "";

        countryCount.textContent = "";
        loadingMessage.textContent = "";
        errorMessage.textContent = "";
        noResult.textContent = "";

        return;
    }

    const requestNumber = ++currentRequest;

    loadingMessage.textContent = "Loading countries...";
    errorMessage.textContent = "";
    noResult.textContent = "";

    countriesContainer.innerHTML = "";
    countryCount.textContent = "";

    try {

        let countries = await fetchCountries(
            searchTerm,
            selectedRegion
        );

        // Ignore an older request if the visitor has made
        // another search while it was still loading.

        if (requestNumber !== currentRequest) {
            return;
        }

        // Sort alphabetically.

        if (selectedSort === "name") {

            countries.sort(function (a, b) {

                return getCountryName(a).localeCompare(
                    getCountryName(b)
                );

            });

        }

        // Sort by population, largest first.

        if (selectedSort === "population") {

            countries.sort(function (a, b) {

                return (b.population || 0) - (a.population || 0);

            });

        }

        loadingMessage.textContent = "";

        displayCountries(countries);

    } catch (error) {

        if (requestNumber !== currentRequest) {
            return;
        }

        loadingMessage.textContent = "";

        errorMessage.textContent =
            `Something went wrong: ${error.message}`;

        console.error("Globe View API Error:", error);

    }
}


// =====================================
// SEARCH INPUT
// =====================================

searchInput.addEventListener("input", function () {

    clearTimeout(searchTimer);

    searchTimer = setTimeout(function () {

        updateCountries();

    }, 400);

});


// =====================================
// REGION FILTER
// =====================================

regionFilter.addEventListener("change", function () {

    clearTimeout(searchTimer);

    updateCountries();

});


// =====================================
// SORT COUNTRIES
// =====================================

sortSelect.addEventListener("change", function () {

    clearTimeout(searchTimer);

    updateCountries();

});


// =====================================
// EXPLORE COUNTRIES BUTTON
// =====================================

const exploreButton = document.querySelector("#home button");

exploreButton.addEventListener("click", function () {

    document.getElementById("search-filter").scrollIntoView({
        behavior: "smooth"
    });

    searchInput.focus();

});


// =====================================
// COUNTRY DETAILS
// =====================================

function showCountryDetails(country) {

    detailsContainer.innerHTML = "";

    detailsSection.style.display = "block";

    const backButton = document.createElement("button");
    backButton.textContent = "Close Details";

    backButton.addEventListener("click", function () {

        detailsSection.style.display = "none";

    });

    const name = document.createElement("h3");
    name.textContent = getCountryName(country);

    const flag = document.createElement("img");
    flag.src = getFlag(country);
    flag.alt = `${getCountryName(country)} flag`;

    const capital =
        country.capitals?.map(item => item.name).join(", ") ||
        "Not available";

    const currencies = country.currencies
        ? Object.values(country.currencies)
            .map(item => item.name || item.code || "")
            .filter(Boolean)
            .join(", ")
        : "Not available";

    const languages = country.languages
        ? country.languages
            .map(item => item.name || item.english || "")
            .filter(Boolean)
            .join(", ")
        : "Not available";

    const details = [

        `Official Name: ${country.names?.official || "Not available"}`,

        `Capital: ${capital}`,

        `Region: ${country.region || "Not available"}`,

        `Subregion: ${country.subregion || "Not available"}`,

        `Population: ${
            typeof country.population === "number"
                ? country.population.toLocaleString()
                : "Not available"
        }`,

        `Area: ${
            country.area?.kilometers
                ? `${country.area.kilometers.toLocaleString()} km²`
                : "Not available"
        }`,

        `Currencies: ${currencies}`,

        `Languages: ${languages}`

    ];

    detailsContainer.append(
        backButton,
        name,
        flag
    );

    details.forEach(function (information) {

        const paragraph = document.createElement("p");

        paragraph.textContent = information;

        detailsContainer.appendChild(paragraph);

    });

    detailsSection.scrollIntoView({
        behavior: "smooth"
    });

}


// =====================================
// ADD OR REMOVE FAVOURITES
// =====================================

function toggleFavourite(country) {

    let favourites = getFavourites();

    const countryCode = getCountryCode(country);

    const alreadySaved = favourites.some(function (item) {

        return getCountryCode(item) === countryCode;

    });

    if (alreadySaved) {

        favourites = favourites.filter(function (item) {

            return getCountryCode(item) !== countryCode;

        });

    } else {

        favourites.push(country);

    }

    saveFavourites(favourites);

    displayFavourites();

}


// =====================================
// DISPLAY FAVOURITE COUNTRIES
// =====================================

function displayFavourites() {

    const favourites = getFavourites();

    favouritesContainer.innerHTML = "";

    if (favourites.length === 0) {

        emptyFavourites.style.display = "block";

        return;
    }

    emptyFavourites.style.display = "none";

    favourites.forEach(function (country) {

        const card = createCountryCard(country, true);

        favouritesContainer.appendChild(card);

    });

}


// =====================================
// START THE WEBSITE
// =====================================

displayFavourites();

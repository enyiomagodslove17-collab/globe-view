
// 1. SELECT HTML ELEMENTS

const countriesContainer = document.querySelector("#countries-container");
const searchInput = document.querySelector("#search-input");
const regionFilter = document.querySelector("#region-filter");
const sortSelect = document.querySelector("#sort-select");

const countryCount = document.querySelector("#country-count");
const loadingMessage = document.querySelector("#loading-message");
const errorMessage = document.querySelector("#error-message");
const noResult = document.querySelector("#no-result");

const detailsContainer = document.querySelector("#details-container");
const favouritesContainer = document.querySelector("#favourites-container");
const emptyFavourites = document.querySelector("#empty-favourites");


// 2. API ADDRESS

const API_URL = "https://api.restcountries.com/countries/v5";


// 3. STORE COUNTRY DATA

let allCountries = [];

let favourites = JSON.parse(
    localStorage.getItem("globeViewFavourites")
) || [];


// 4. FETCH ALL COUNTRIES

async function fetchCountries() {
    loadingMessage.textContent = "Loading countries...";
    errorMessage.textContent = "";

    try {
        let offset = 0;
        const limit = 100;
        let hasMore = true;

        allCountries = [];

        while (hasMore) {
            const response = await fetch(
                `${API_URL}?limit=${limit}&offset=${offset}`,
                {
                    headers: {
                        Authorization: `Bearer ${API_KEY}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.errors?.[0]?.message || "Unable to load countries."
                );
            }

            const countries = data.data.objects;

            allCountries.push(...countries);

            hasMore = data.data.meta.more;
            offset += limit;
        }

        displayCountries(allCountries);
        displayFavourites();

    } catch (error) {
        errorMessage.textContent = error.message;
        console.error("API ERROR:", error);

    } finally {
        loadingMessage.textContent = "";
    }
}


// 5. GET COUNTRY INFORMATION

function getCountryName(country) {
    return country.names?.common || "Unknown country";
}

function getCountryFlag(country) {
    return country.flag?.url_svg || "";
}

function getCountryCapital(country) {
    return country.capitals?.map(capital => capital.name).join(", ")
        || "No capital listed";
}


// 6. DISPLAY COUNTRY CARDS

function displayCountries(countries) {
    countriesContainer.innerHTML = "";
    noResult.textContent = "";

    countryCount.textContent = `${countries.length} countries found`;

    if (countries.length === 0) {
        noResult.textContent = "No countries found.";
        return;
    }

    countries.forEach(country => {
        const countryCard = document.createElement("div");

        countryCard.className = "country-card";

        const name = getCountryName(country);
        const flag = getCountryFlag(country);
        const capital = getCountryCapital(country);
        const code = country.codes?.alpha_3;

        const flagDisplay = flag
            ? `<img src="${flag}" alt="Flag of ${name}">`
            : `<span>${country.flag?.emoji || ""}</span>`;

        countryCard.innerHTML = `
            ${flagDisplay}

            <div class="country-card-content">
                <h3>${name}</h3>

                <p><strong>Capital:</strong> ${capital}</p>

                <p><strong>Region:</strong>
                    ${country.region || "Not available"}
                </p>

                <p><strong>Population:</strong>
                    ${(country.population || 0).toLocaleString()}
                </p>

                <button class="details-button">View Details</button>

                <button class="favourite-button">
                    ❤️
                </button>
            </div>
        `;

        countryCard.querySelector(".details-button")
            .addEventListener("click", () => {
                showCountryDetails(country);
            });

        countryCard.querySelector(".favourite-button")
            .addEventListener("click", () => {
                toggleFavourite(code);
            });

        countriesContainer.appendChild(countryCard);
    });
}


// 7. SEARCH COUNTRIES

function searchCountries() {
    const searchTerm = searchInput.value.toLowerCase().trim();

    const filteredCountries = allCountries.filter(country => {
        return getCountryName(country)
            .toLowerCase()
            .includes(searchTerm);
    });

    applyFilters(filteredCountries);
}


// 8. FILTER COUNTRIES BY REGION

function filterByRegion(countries) {
    const selectedRegion = regionFilter.value;

    if (selectedRegion === "") {
        return countries;
    }

    return countries.filter(country => {
        return country.region === selectedRegion;
    });
}


// 9. SORT COUNTRIES

function sortCountries(countries) {
    const sortValue = sortSelect.value;

    const sortedCountries = [...countries];

    if (sortValue === "name") {
        sortedCountries.sort((a, b) =>
            getCountryName(a).localeCompare(getCountryName(b))
        );
    }

    if (sortValue === "population") {
        sortedCountries.sort((a, b) =>
            (b.population || 0) - (a.population || 0)
        );
    }

    return sortedCountries;
}


// 10. COMBINE SEARCH, FILTER AND SORT

function applyFilters(countries = allCountries) {
    let result = countries;

    result = filterByRegion(result);
    result = sortCountries(result);

    displayCountries(result);
}


// 11. SHOW COUNTRY DETAILS

function showCountryDetails(country) {
    const name = getCountryName(country);

    const languages = country.languages
        ?.map(language => language.name)
        .filter(Boolean)
        .join(", ") || "Not available";

    const currencies = country.currencies
        ? Object.values(country.currencies)
            .map(currency => currency.name)
            .filter(Boolean)
            .join(", ")
        : "Not available";

    const capital = getCountryCapital(country);

    const flag = getCountryFlag(country);

    detailsContainer.innerHTML = `
        <div class="country-details-card">

            <h2>${name}</h2>

            ${flag ? `<img src="${flag}" alt="Flag of ${name}">` : ""}

            <p><strong>Official Name:</strong>
                ${country.names?.official || "Not available"}
            </p>

            <p><strong>Capital:</strong> ${capital}</p>

            <p><strong>Region:</strong>
                ${country.region || "Not available"}
            </p>

            <p><strong>Subregion:</strong>
                ${country.subregion || "Not available"}
            </p>

            <p><strong>Population:</strong>
                ${(country.population || 0).toLocaleString()}
            </p>

            <p><strong>Languages:</strong> ${languages}</p>

            <p><strong>Currencies:</strong> ${currencies}</p>

        </div>
    `;

    detailsContainer.scrollIntoView({
        behavior: "smooth"
    });
}


// 12. ADD OR REMOVE FAVOURITES

function toggleFavourite(countryCode) {
    if (!countryCode) return;

    if (favourites.includes(countryCode)) {
        favourites = favourites.filter(code => code !== countryCode);
    } else {
        favourites.push(countryCode);
    }

    localStorage.setItem(
        "globeViewFavourites",
        JSON.stringify(favourites)
    );

    displayFavourites();
    applyFilters();
}


// 13. DISPLAY FAVOURITE COUNTRIES

function displayFavourites() {
    favouritesContainer.innerHTML = "";

    const favouriteCountries = allCountries.filter(country => {
        return favourites.includes(country.codes?.alpha_3);
    });

    emptyFavourites.style.display =
        favouriteCountries.length === 0 ? "block" : "none";

    favouriteCountries.forEach(country => {
        const favouriteCard = document.createElement("div");

        favouriteCard.className = "country-card";

        const name = getCountryName(country);
        const flag = getCountryFlag(country);

        favouriteCard.innerHTML = `
            ${flag ? `<img src="${flag}" alt="Flag of ${name}">` : ""}

            <h3>${name}</h3>

            <button class="remove-favourite">
                Remove Favourite
            </button>
        `;

        favouriteCard.querySelector(".remove-favourite")
            .addEventListener("click", () => {
                toggleFavourite(country.codes?.alpha_3);
            });

        favouritesContainer.appendChild(favouriteCard);
    });
}


// 14. CONNECT SEARCH AND FILTER CONTROLS

searchInput.addEventListener("input", searchCountries);

regionFilter.addEventListener("change", searchCountries);

sortSelect.addEventListener("change", searchCountries);


// 15. START THE WEBSITE

fetchCountries();

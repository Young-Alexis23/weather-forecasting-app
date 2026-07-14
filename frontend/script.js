/**
 * script.js - Full Technical Compliance Core
 */

const OWM_API_KEY = '7a4eb1253149740c1030f1b20a440dde'; // Paste your working key here
const FLASK_URL = 'http://127.0.0.1:5000/api/predict';

const designPhotoProfiles = {
    Clear: 'url("https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80")',       
    Clouds: 'url("https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=1200&q=80")',      
    Rain: 'url("https://images.unsplash.com/photo-1438449805896-28a666819a20?auto=format&fit=crop&w=1200&q=80")',        
    Thunderstorm: 'url("https://images.unsplash.com/photo-1605721911519-3dfeb3be25e7?auto=format&fit=crop&w=1200&q=80")',
    Default: 'url("https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=1200&q=80")'      
};

let globalCurrentCel = 0;
let globalForecastArray = []; 
let currentUnitSystem = "C";  

function calculateCelsiusToFahrenheit(c) { return (c * 9/5) + 32; }

function transitionBackground(imageUrl) {
    const layer1 = document.getElementById("bg-layer-1");
    const layer2 = document.getElementById("bg-layer-2");
    const imgBuffer = new Image();
    imgBuffer.src = imageUrl.replace('url("', '').replace('")', '');
    imgBuffer.onload = () => {
        let activeLayer = layer1.style.opacity === "1" || layer1.style.opacity === "" ? 1 : 2;
        if (activeLayer === 1) {
            layer2.style.backgroundImage = imageUrl; layer2.style.opacity = "1"; layer1.style.opacity = "0";
        } else {
            layer1.style.backgroundImage = imageUrl; layer1.style.opacity = "1"; layer2.style.opacity = "0";
        }
    };
}

document.addEventListener("DOMContentLoaded", () => {
    // FR8: Retrieve persistent cross-session preferences on load initialization
    const savedUnit = localStorage.getItem("preferredUnit");
    if (savedUnit) {
        currentUnitSystem = savedUnit;
        document.getElementById("unit-toggle").innerText = `°${currentUnitSystem}`;
    }
    const savedCity = localStorage.getItem("lastSearchedCity");
    const fallbackCity = (savedCity && savedCity !== "undefined" && savedCity !== "null") ? savedCity : "Lagos";

    // FR2: Execute Automated Browser Geolocation Pipeline Identification
    if (navigator.geolocation) {
        document.getElementById("ui-description").innerText = "Syncing local coordinates...";
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                await executePipelineByCoords(lat, lon);
            },
            (error) => {
                console.warn("Location permission denied. Invoking fallback memory index.");
                executePipeline(fallbackCity);
            },
            { timeout: 5000 }
        );
    } else {
        executePipeline(fallbackCity);
    }

    document.getElementById("search-btn").addEventListener("click", () => {
        const q = document.getElementById("city-input").value.trim(); if (q) executePipeline(q);
    });

    document.getElementById("city-input").addEventListener("keypress", (e) => {
        if (e.key === 'Enter') {
            const q = document.getElementById("city-input").value.trim(); if (q) executePipeline(q);
        }
    });

    // FR5: Instant Client-Side Temperature Converter Interface Module
    document.getElementById("unit-toggle").addEventListener("click", () => {
        currentUnitSystem = currentUnitSystem === "C" ? "F" : "C";
        document.getElementById("unit-toggle").innerText = `°${currentUnitSystem}`;
        localStorage.setItem("preferredUnit", currentUnitSystem); 
        renderTemperatureDisplayNodes();
    });
});

async function executePipelineByCoords(lat, lon) {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}&units=metric`;
    await processWeatherDataStream(url);
}

async function executePipeline(cityName) {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&appid=${OWM_API_KEY}&units=metric`;
    await processWeatherDataStream(url);
}

async function processWeatherDataStream(apiUrl) {
    try {
        document.getElementById("ui-description").innerText = "Accessing data streams...";
        document.getElementById("error-card").classList.add("hidden");

        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error("Target location indices not verified by API gateway.");
        const weatherData = await response.json();

        globalCurrentCel = weatherData.main.temp;
        const humidity = weatherData.main.humidity;
        const pressure = weatherData.main.pressure;
        const condition = weatherData.weather[0].main;

        document.getElementById("ui-location").innerText = weatherData.name;
        document.getElementById("ui-description").innerText = weatherData.weather[0].description;
        document.getElementById("ui-humidity").innerText = `${humidity}%`;
        document.getElementById("ui-wind").innerText = `${Math.round(weatherData.wind.speed * 3.6)} km/h`;
        document.getElementById("ui-pressure").innerText = `${pressure} hPa`;
        document.getElementById("ui-clouds").innerText = `${weatherData.clouds.all}%`;

        localStorage.setItem("lastSearchedCity", weatherData.name); // FR8 persistence

        // Objective b — FR4: Dynamic UI Theme Adaptation
        let isDay = weatherData.weather[0].icon.includes('d');
        transitionBackground(designPhotoProfiles[condition] || designPhotoProfiles.Default);

        // Invoke the Documented Machine Learning Query Pipeline
        await fetchMLForecast(globalCurrentCel, humidity, pressure);

    } catch (err) {
        document.getElementById("error-card").innerText = `⚠️ Pipeline Disruption: ${err.message}`;
        document.getElementById("error-card").classList.remove("hidden");
        document.getElementById("ui-description").innerText = "Sync failure.";
    }
}

// Objective c — FR6: Documented Front-End Flask Query Handler
async function fetchMLForecast(temp, humidity, pressure) {
    const response = await fetch(FLASK_URL, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ temp, humidity, pressure })
    });
    if (!response.ok) return;
    const data = await response.json();

    if (data.status === "success") {
        document.getElementById("ui-thi-badge").innerText = `THI: ${data.meta.calculated_thi}`;
        document.getElementById("ui-thi-badge").classList.remove("hidden");

        // Client-Side Bioclimatic Risk Mitigation Alert Banner Logic
        const alertBanner = document.getElementById("notification-banner");
        if (data.meta.calculated_thi >= 27.5 || humidity > 80.0) {
            alertBanner.className = "w-full max-w-xl rounded-2xl p-3.5 text-center text-xs font-semibold mt-6 bg-amber-500/20 text-amber-200 border border-amber-500/30 animate-pulse";
            alertBanner.innerText = `⚠️ Smart Alert: Significant moisture saturation detected. Expect precipitation variants.`;
        } else {
            alertBanner.className = "w-full max-w-xl rounded-2xl p-3.5 text-center text-xs font-medium mt-6 bg-white/5 text-white/70 border border-white/10";
            alertBanner.innerText = `✅ System Status: Stable atmospheric conditions predicted across the current baseline.`;
        }

        globalForecastArray = data.forecast; 
        renderTemperatureDisplayNodes(); 
    }
}

function renderTemperatureDisplayNodes() {
    const displayedHeroTemp = currentUnitSystem === "C" ? Math.round(globalCurrentCel) : Math.round(calculateCelsiusToFahrenheit(globalCurrentCel));
    document.getElementById("ui-temp-display").innerText = `${displayedHeroTemp}°`;

    const deck = document.getElementById("ai-forecast-deck");
    deck.innerHTML = "";

    globalForecastArray.forEach(item => {
        const tempValue = currentUnitSystem === "C" ? Math.round(item.temp) : Math.round(calculateCelsiusToFahrenheit(item.temp));
        const conditionIcon = item.temp > 24 ? "☀️" : "☁️";

        const row = document.createElement("div");
        row.className = "flex items-center justify-between py-2.5 text-sm font-medium text-white/90 first:pt-0 last:pb-0";
        row.innerHTML = `
            <span class="w-24 text-left tracking-wide">${item.horizon}</span>
            <span class="text-lg w-10 text-center">${conditionIcon}</span>
            <span class="text-[10px] opacity-25 font-mono tracking-wider hidden sm:inline">RANDOM FOREST INFERENCE</span>
            <span class="w-12 text-right font-semibold text-base">${tempValue}°</span>
        `;
        deck.appendChild(row);
    });
}
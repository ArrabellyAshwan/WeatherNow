const sampleWeather = {
    current: {
        city: "Warangal, India",
        temperature: 28,
        condition: "sunny",
        wind: 12,
        humidity: 65
    },

    daily: [
        { date: "2026-12-16", condition: "sunny", max: 30, min: 22 },
        { date: "2026-12-17", condition: "cloudy", max: 29, min: 21 },
        { date: "2026-12-18", condition: "rain", max: 26, min: 20 },
        { date: "2026-12-19", condition: "sunny", max: 31, min: 23 },
        { date: "2026-12-20", condition: "cloudy", max: 27, min: 21 },
        { date: "2026-12-21", condition: "rain", max: 28, min: 22 },
        { date: "2026-12-22", condition: "sunny", max: 32, min: 24 }
    ]
};

let unit = "C";
async function getCoordinates(city) {

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to find city");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found");
    }

    return data.results[0];
}
async function getWeather(lat, lon) {

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to fetch weather data");
    }

    const data = await response.json();

    return data;
}

function convertWeatherData(data, city) {

    const current = data.current;
    const daily = data.daily;

    return {
        current: {
            city: city,
            temperature: current.temperature_2m,
            condition: current.weather_code,
            wind: current.wind_speed_10m,
            humidity: current.relative_humidity_2m
        },

        daily: daily.time.map((date, index) => ({
            date: date,
            condition: daily.weather_code[index],
            max: daily.temperature_2m_max[index],
            min: daily.temperature_2m_min[index]
        }))
    };
}

function toFahrenheit(celsius) {
    return Math.round((celsius * 9 / 5) + 32);
}

function getWeatherEmoji(code) {

    if (code === 0) return "☀️";
    if (code === 1) return "🌤️";
    if (code === 2) return "⛅";
    if (code === 3) return "☁️";

    if (code === 45 || code === 48) return "🌫️";

    if (code >= 51 && code <= 57) return "🌦️";

    if (code >= 61 && code <= 65) return "🌧️";

    if (code >= 71 && code <= 77) return "❄️";

    if (code >= 80 && code <= 82) return "🌧️";

    if (code >= 95 && code <= 99) return "⛈️";

    return "🌤️";
}

function formatTemperature(temp) {
    const value = unit === "C" ? temp : toFahrenheit(temp);
    return `${value}°${unit}`;
}


function renderCurrent(data) {
    document.getElementById("location").textContent = data.city;

    document.getElementById("temperature").textContent =
        formatTemperature(data.temperature);

    document.getElementById("condition").textContent =
        `${getWeatherEmoji(data.condition)} ${getWeatherCondition(data.condition)}`

    document.getElementById("weatherIcon").textContent =
        getWeatherEmoji(data.condition);

    document.getElementById("wind").textContent =
        `💨 Wind Speed: ${data.wind} km/h`;

    document.getElementById("humidity").textContent =
        `💧 Humidity: ${data.humidity}%`;
}

function getWeatherCondition(code) {

    if (code === 0) return "Clear Sky";
    if (code === 1) return "Mainly Clear";
    if (code === 2) return "Partly Cloudy";
    if (code === 3) return "Overcast";
    if (code === 45 || code === 48) return "Fog";
    if (code >= 51 && code <= 57) return "Drizzle";
    if (code >= 61 && code <= 65) return "Rain";
    if (code >= 71 && code <= 77) return "Snow";
    if (code >= 80 && code <= 82) return "Rain Showers";
    if (code >= 95 && code <= 99) return "Thunderstorm";

    return "Unknown";
}

function renderForecast(days) {
    const container = document.getElementById("forecastContainer");

    container.innerHTML = days.map((day, index) => {
        const dayName = new Date(
            `${day.date}T12:00:00`
        ).toLocaleDateString("en-IN", {
            weekday: "short"
        });

        return `
            <div class="forecast-card">
                <h3>${dayName}</h3>
                <span>${getWeatherEmoji(day.condition)}</span>
                <p>${formatTemperature(day.max)} / ${formatTemperature(day.min)}</p>
            </div>
        `;
    }).join("");
}


function renderDashboard() {
    renderCurrent(sampleWeather.current);
    renderForecast(sampleWeather.daily);

    document.getElementById("celsiusBtn")
        .classList.toggle("active", unit === "C");

    document.getElementById("fahrenheitBtn")
        .classList.toggle("active", unit === "F");
}


document.getElementById("celsiusBtn").addEventListener("click", () => {
    unit = "C";
    renderDashboard();
});

document.getElementById("fahrenheitBtn").addEventListener("click", () => {
    unit = "F";
    renderDashboard();
});


document.getElementById("searchForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const cityInput = document.getElementById("city");
    const cityName = cityInput.value.trim();
    const message = document.getElementById("message");
    const searchButton = document.querySelector("#searchForm button");

    if (cityName === "") {
        message.textContent = "Please enter a city name!";
        cityInput.focus();
        return;
    }

    try {

        message.textContent = "Loading...";
        searchButton.disabled = true;

        const location = await getCoordinates(cityName);

        const weatherData = await getWeather(
            location.latitude,
            location.longitude
        );

        const convertedData = convertWeatherData(
            weatherData,
            `${location.name}, ${location.country}`
        );

        sampleWeather.current = convertedData.current;
        sampleWeather.daily = convertedData.daily;

        renderDashboard();

        message.textContent = "Weather updated successfully!";

        cityInput.value = "";

    } catch (error) {

        message.textContent = error.message;

    } finally {

        searchButton.disabled = false;

    }

});
// OpenWeatherMap API Configuration
const API_KEY = '8ec889f1f9a8fb4d758ff7a519be89c4'; // User will need to add their API key
const API_BASE_URL = 'https://api.openweathermap.org/data/2.5';

// State Management
let currentUnit = 'metric'; // 'metric' for Celsius, 'imperial' for Fahrenheit
let recentSearches = JSON.parse(localStorage.getItem('recentSearches')) || [];

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const unitToggle = document.getElementById('unitToggle');
const currentWeatherSection = document.getElementById('currentWeather');
const forecastSection = document.getElementById('forecast');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');
const closeError = document.getElementById('closeError');
const recentSearchesContainer = document.getElementById('recentSearches');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderRecentSearches();
    setupEventListeners();
    
    // Check if API key is set
    if (API_KEY === '8ec889f1f9a8fb4d758ff7a519be89c4') {
        showError('Por favor, configure sua chave API do OpenWeatherMap no arquivo script.js. Obtenha uma chave gratuita em: https://openweathermap.org/api');
    }
});

// Event Listeners
function setupEventListeners() {
    searchBtn.addEventListener('click', handleSearch);
    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    locationBtn.addEventListener('click', handleGeolocation);
    unitToggle.addEventListener('click', toggleUnit);
    closeError.addEventListener('click', hideError);
}

// Search Handler
async function handleSearch() {
    const city = cityInput.value.trim();
    if (!city) {
        showError('Por favor, digite o nome de uma cidade');
        return;
    }
    
    await fetchWeatherByCity(city);
}

// Geolocation Handler
function handleGeolocation() {
    if (!navigator.geolocation) {
        showError('Geolocalização não é suportada pelo seu navegador');
        return;
    }
    
    showLoading();
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            await fetchWeatherByCoords(latitude, longitude);
        },
        (error) => {
            hideLoading();
            showError('Não foi possível obter sua localização. Verifique as permissões do navegador.');
        }
    );
}

// Fetch Weather by City
async function fetchWeatherByCity(city) {
    showLoading();
    
    try {
        // Current Weather
        const currentResponse = await fetch(
            `${API_BASE_URL}/weather?q=${encodeURIComponent(city)}&units=${currentUnit}&lang=pt_br&appid=${API_KEY}`
        );
        
        if (!currentResponse.ok) {
            throw new Error('Cidade não encontrada');
        }
        
        const currentData = await currentResponse.json();
        
        // 5-Day Forecast
        const forecastResponse = await fetch(
            `${API_BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=${currentUnit}&lang=pt_br&appid=${API_KEY}`
        );
        
        const forecastData = await forecastResponse.json();
        
        // Update UI
        displayCurrentWeather(currentData);
        displayForecast(forecastData);
        
        // Save to recent searches
        addToRecentSearches(city);
        
        hideLoading();
        hideError();
        
    } catch (error) {
        hideLoading();
        showError(error.message || 'Erro ao buscar dados do clima');
    }
}

// Fetch Weather by Coordinates
async function fetchWeatherByCoords(lat, lon) {
    try {
        // Current Weather
        const currentResponse = await fetch(
            `${API_BASE_URL}/weather?lat=${lat}&lon=${lon}&units=${currentUnit}&lang=pt_br&appid=${API_KEY}`
        );
        
        const currentData = await currentResponse.json();
        
        // 5-Day Forecast
        const forecastResponse = await fetch(
            `${API_BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=${currentUnit}&lang=pt_br&appid=${API_KEY}`
        );
        
        const forecastData = await forecastResponse.json();
        
        // Update UI
        displayCurrentWeather(currentData);
        displayForecast(forecastData);
        
        // Save to recent searches
        addToRecentSearches(currentData.name);
        
        hideLoading();
        hideError();
        
    } catch (error) {
        hideLoading();
        showError('Erro ao buscar dados do clima');
    }
}

// Display Current Weather
function displayCurrentWeather(data) {
    const tempUnit = currentUnit === 'metric' ? '°C' : '°F';
    const windUnit = currentUnit === 'metric' ? 'km/h' : 'mph';
    
    document.getElementById('cityName').textContent = `${data.name}, ${data.sys.country}`;
    document.getElementById('currentDate').textContent = formatDate(new Date());
    document.getElementById('temperature').textContent = Math.round(data.main.temp);
    document.getElementById('tempUnit').textContent = tempUnit;
    document.getElementById('weatherDescription').textContent = data.weather[0].description;
    document.getElementById('feelsLike').textContent = `${Math.round(data.main.feels_like)}${tempUnit}`;
    document.getElementById('humidity').textContent = `${data.main.humidity}%`;
    document.getElementById('windSpeed').textContent = `${Math.round(data.wind.speed * 3.6)} ${windUnit}`;
    document.getElementById('pressure').textContent = `${data.main.pressure} hPa`;
    
    // Weather Icon
    const iconElement = document.getElementById('weatherIconLarge');
    const weatherIcon = getWeatherIcon(data.weather[0].main);
    iconElement.innerHTML = `<img src="${weatherIcon}" alt="${data.weather[0].description}">`;
    
    currentWeatherSection.style.display = 'block';
}

// Display Forecast
function displayForecast(data) {
    const forecastGrid = document.getElementById('forecastGrid');
    forecastGrid.innerHTML = '';
    
    // Get one forecast per day (around noon)
    const dailyForecasts = data.list.filter(item => 
        item.dt_txt.includes('12:00:00')
    ).slice(0, 5);
    
    const tempUnit = currentUnit === 'metric' ? '°C' : '°F';
    
    dailyForecasts.forEach(forecast => {
        const date = new Date(forecast.dt * 1000);
        const weatherIcon = getWeatherIcon(forecast.weather[0].main);
        
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-date">${formatDateShort(date)}</div>
            <div class="forecast-icon">
                <img src="${weatherIcon}" alt="${forecast.weather[0].description}">
            </div>
            <div class="forecast-temp">${Math.round(forecast.main.temp)}${tempUnit}</div>
            <div class="forecast-temp-range">
                Máx: ${Math.round(forecast.main.temp_max)}${tempUnit} | 
                Mín: ${Math.round(forecast.main.temp_min)}${tempUnit}
            </div>
            <div class="forecast-description">${forecast.weather[0].description}</div>
        `;
        
        forecastGrid.appendChild(card);
    });
    
    forecastSection.style.display = 'block';
}

// Get Weather Icon
function getWeatherIcon(weatherMain) {
    const icons = {
        'Clear': 'https://mgx-backend-cdn.metadl.com/generate/images/921362/2026-01-20/d8dfdfb9-181c-4f19-9beb-368024d76f75.png',
        'Clouds': 'https://mgx-backend-cdn.metadl.com/generate/images/921362/2026-01-20/594429a9-ef60-4efd-9282-46147079ccea.png',
        'Rain': 'https://mgx-backend-cdn.metadl.com/generate/images/921362/2026-01-20/04d204d8-3a0a-4b55-ba5c-3d2a9c5fd433.png',
        'Drizzle': 'https://mgx-backend-cdn.metadl.com/generate/images/921362/2026-01-20/04d204d8-3a0a-4b55-ba5c-3d2a9c5fd433.png',
        'Thunderstorm': 'https://mgx-backend-cdn.metadl.com/generate/images/921362/2026-01-20/04d204d8-3a0a-4b55-ba5c-3d2a9c5fd433.png',
        'Snow': 'https://mgx-backend-cdn.metadl.com/generate/images/921362/2026-01-20/594429a9-ef60-4efd-9282-46147079ccea.png',
        'Mist': 'https://mgx-backend-cdn.metadl.com/generate/images/921362/2026-01-20/594429a9-ef60-4efd-9282-46147079ccea.png',
        'Fog': 'https://mgx-backend-cdn.metadl.com/generate/images/921362/2026-01-20/594429a9-ef60-4efd-9282-46147079ccea.png'
    };
    
    return icons[weatherMain] || icons['Clear'];
}

// Toggle Temperature Unit
function toggleUnit() {
    currentUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
    unitToggle.textContent = currentUnit === 'metric' ? '°C' : '°F';
    
    // Refresh current city if displayed
    const cityName = document.getElementById('cityName').textContent;
    if (cityName !== '-') {
        const city = cityName.split(',')[0];
        fetchWeatherByCity(city);
    }
}

// Recent Searches Management
function addToRecentSearches(city) {
    // Remove if already exists
    recentSearches = recentSearches.filter(item => 
        item.toLowerCase() !== city.toLowerCase()
    );
    
    // Add to beginning
    recentSearches.unshift(city);
    
    // Keep only last 5
    recentSearches = recentSearches.slice(0, 5);
    
    // Save to localStorage
    localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
    
    renderRecentSearches();
}

function renderRecentSearches() {
    if (recentSearches.length === 0) {
        recentSearchesContainer.innerHTML = '';
        return;
    }
    
    recentSearchesContainer.innerHTML = '<p style="font-size: 14px; color: var(--text-medium); margin-bottom: 8px;">Buscas recentes:</p>';
    
    recentSearches.forEach(city => {
        const item = document.createElement('span');
        item.className = 'recent-search-item';
        item.textContent = city;
        item.addEventListener('click', () => {
            cityInput.value = city;
            fetchWeatherByCity(city);
        });
        recentSearchesContainer.appendChild(item);
    });
}

// Utility Functions
function formatDate(date) {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    return date.toLocaleDateString('pt-BR', options);
}

function formatDateShort(date) {
    const options = { 
        weekday: 'short', 
        day: 'numeric', 
        month: 'short' 
    };
    return date.toLocaleDateString('pt-BR', options);
}

function showLoading() {
    loading.style.display = 'flex';
}

function hideLoading() {
    loading.style.display = 'none';
}

function showError(message) {
    errorText.textContent = message;
    errorMessage.style.display = 'flex';
    
    // Auto hide after 5 seconds
    setTimeout(hideError, 5000);
}

function hideError() {
    errorMessage.style.display = 'none';
}
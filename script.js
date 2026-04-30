const API_KEY = '87b83a883bcffa621c3683781c05bf31';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

// Stored weather data for unit switching
let weatherData = null;
let currentUnit = 'C';

// DOM Elements
const cityInput   = document.getElementById('cityInput');
const weatherCard = document.getElementById('weatherCard');
const emptyState  = document.getElementById('emptyState');
const loading     = document.getElementById('loading');
const errorBox    = document.getElementById('errorBox');

// ===== ENTER KEY SUPPORT =====
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') fetchWeather();
});

// ===== QUICK SEARCH =====
function quickSearch(city) {
  cityInput.value = city;
  fetchWeather();
}

// ===== MAIN FETCH FUNCTION =====
async function fetchWeather() {
  const city = cityInput.value.trim();
  if (!city) return;

  showLoading();
  hideError();

  try {
    const res = await fetch(`${BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);

    if (!res.ok) {
      if (res.status === 404) throw new Error('City not found');
      if (res.status === 401) throw new Error('Invalid API key');
      throw new Error('Network error');
    }

    const data = await res.json();
    weatherData = data;
    currentUnit = 'C';

    displayWeather(data);
    setUnitButtons('C');

  } catch (err) {
    showError(err.message);
  } finally {
    hideLoading();
  }
}

// ===== DISPLAY WEATHER =====
function displayWeather(data) {
  const { name, sys, weather, main, wind, visibility } = data;

  // Location
  document.getElementById('cityName').textContent = name;
  document.getElementById('countryName').textContent = getFullCountry(sys.country);
  document.getElementById('dateTime').textContent = formatDateTime();

  // Weather condition
  document.getElementById('weatherEmoji').textContent = getWeatherEmoji(weather[0].id);
  document.getElementById('weatherDesc').textContent = weather[0].description;

  // Temperature
  document.getElementById('tempMain').textContent = `${Math.round(main.temp)}°`;
  document.getElementById('feelsLike').textContent = `${Math.round(main.feels_like)}°`;
  document.getElementById('tempMin').textContent = `${Math.round(main.temp_min)}°`;
  document.getElementById('tempMax').textContent = `${Math.round(main.temp_max)}°`;

  // Stats
  document.getElementById('humidity').textContent = `${main.humidity}%`;
  document.getElementById('windSpeed').textContent = `${Math.round(wind.speed * 3.6)} km/h`;
  document.getElementById('visibility').textContent = `${(visibility / 1000).toFixed(1)} km`;
  document.getElementById('pressure').textContent = `${main.pressure} hPa`;

  // Sunrise / Sunset (convert UNIX + offset to local time)
  const offset = data.timezone;
  document.getElementById('sunrise').textContent = unixToTime(sys.sunrise, offset);
  document.getElementById('sunset').textContent = unixToTime(sys.sunset, offset);

  // Temp range bar — visual fill based on temp relative to min/max
  const range = main.temp_max - main.temp_min || 1;
  const fillPct = ((main.temp - main.temp_min) / range) * 100;
  document.getElementById('tempRangeFill').style.width = `${Math.max(10, Math.min(90, fillPct))}%`;

  // Show card
  emptyState.style.display = 'none';
  weatherCard.classList.add('show');
}

// ===== UNIT TOGGLE =====
function switchUnit(unit) {
  if (!weatherData || unit === currentUnit) return;
  currentUnit = unit;
  setUnitButtons(unit);

  const { main } = weatherData;
  const convert = (c) => unit === 'F' ? Math.round((c * 9/5) + 32) : Math.round(c);

  document.getElementById('tempMain').textContent = `${convert(main.temp)}°`;
  document.getElementById('feelsLike').textContent = `${convert(main.feels_like)}°`;
  document.getElementById('tempMin').textContent = `${convert(main.temp_min)}°`;
  document.getElementById('tempMax').textContent = `${convert(main.temp_max)}°`;
}

function setUnitButtons(unit) {
  document.getElementById('celsiusBtn').classList.toggle('active', unit === 'C');
  document.getElementById('fahrenheitBtn').classList.toggle('active', unit === 'F');
}

// ===== HELPERS =====

function formatDateTime() {
  const now = new Date();
  return now.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function unixToTime(unix, offsetSeconds) {
  const d = new Date((unix + offsetSeconds) * 1000);
  const h = d.getUTCHours().toString().padStart(2, '0');
  const m = d.getUTCMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

function getFullCountry(code) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}

// Weather condition code → emoji mapping
function getWeatherEmoji(code) {
  if (code >= 200 && code < 300) return '⛈️';   // Thunderstorm
  if (code >= 300 && code < 400) return '🌦️';   // Drizzle
  if (code >= 500 && code < 600) return '🌧️';   // Rain
  if (code >= 600 && code < 700) return '❄️';   // Snow
  if (code >= 700 && code < 800) return '🌫️';   // Mist/Fog
  if (code === 800)               return '☀️';   // Clear sky
  if (code === 801)               return '🌤️';   // Few clouds
  if (code === 802)               return '⛅️';   // Scattered clouds
  if (code >= 803)               return '☁️';   // Broken/overcast
  return '🌡️';
}

// ===== UI STATE HELPERS =====

function showLoading() {
  loading.classList.add('show');
  weatherCard.classList.remove('show');
  emptyState.style.display = 'none';
}

function hideLoading() {
  loading.classList.remove('show');
}

function showError(msg) {
  errorBox.classList.add('show');
  emptyState.style.display = 'block';
  weatherCard.classList.remove('show');
}

function hideError() {
  errorBox.classList.remove('show');
}
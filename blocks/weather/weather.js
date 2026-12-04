const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';

const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

// Get weather condition from WMO weather code
function getWeatherDescription(code) {
  const conditions = {
    0: 'Clear Sky',
    1: 'Mainly Clear',
    2: 'Partly Cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Foggy',
    51: 'Light Drizzle',
    53: 'Moderate Drizzle',
    55: 'Heavy Drizzle',
    61: 'Light Rain',
    63: 'Moderate Rain',
    65: 'Heavy Rain',
    71: 'Light Snow',
    73: 'Moderate Snow',
    75: 'Heavy Snow',
    80: 'Rain Showers',
    81: 'Moderate Rain Showers',
    82: 'Heavy Rain Showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with Hail',
    99: 'Thunderstorm with Hail',
  };

  return conditions[code] || 'Unknown Condition';
}

// Get weather icon
function getWeatherIcon(code, isDay) {
  if (code === 0) return isDay ? '☀️' : '🌙';
  if ([1, 2].includes(code)) return '⛅';
  if (code === 3) return '☁️';
  if ([45, 48].includes(code)) return '🌫️';

  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    return '🌧️';
  }

  if ([71, 73, 75].includes(code)) return '❄️';
  if ([95, 96, 99].includes(code)) return '⛈️';

  return '🌤️';
}

// Search cities for autocomplete
async function searchCities(query) {
  const params = new URLSearchParams({
    name: query,
    count: '5',
    language: 'en',
    format: 'json',
  });

  const response = await fetch(
    `${GEOCODING_API}?${params}`,
  );

  if (!response.ok) {
    throw new Error('Unable to search cities.');
  }

  const data = await response.json();

  return data.results || [];
}

// Get city coordinates
async function getCityCoordinates(city) {
  const cities = await searchCities(city);

  if (!cities.length) {
    throw new Error('City not found.');
  }

  return cities[0];
}

// Get current weather
async function getWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'weather_code',
      'wind_speed_10m',
    ].join(','),
    timezone: 'auto',
  });

  const response = await fetch(
    `${WEATHER_API}?${params}`,
  );

  if (!response.ok) {
    throw new Error('Unable to fetch weather data.');
  }

  return response.json();
}

// Create weather detail element
function createDetail(label, value) {
  const detail = document.createElement('div');
  detail.className = 'weather-detail';

  const title = document.createElement('span');
  title.textContent = label;

  const content = document.createElement('strong');
  content.textContent = value;

  detail.append(title, content);

  return detail;
}

// Create autocomplete suggestion
function createSuggestion(city, onSelect) {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'weather-suggestion';
  button.setAttribute('role', 'option');

  const cityName = document.createElement('strong');
  cityName.textContent = city.name;

  const cityDetails = document.createElement('span');
  cityDetails.textContent = [
    city.admin1,
    city.country,
  ].filter(Boolean).join(', ');

  button.append(cityName, cityDetails);

  button.addEventListener('click', () => onSelect(city));

  return button;
}

// EDS block decoration
export default function decorate(block) {
  // Read default city from document-based authoring
  const city = block.children[0]
    ?.children[1]
    ?.textContent.trim() || 'Ahmedabad';

  // Create weather container
  const container = document.createElement('div');
  container.className = 'weather-container';

  // Create search section
  const search = document.createElement('div');
  search.className = 'weather-search';

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.placeholder = 'Search city...';
  searchInput.setAttribute('aria-label', 'Search city');
  searchInput.setAttribute('autocomplete', 'off');

  const suggestions = document.createElement('div');
  suggestions.className = 'weather-suggestions';
  suggestions.setAttribute('role', 'listbox');

  search.append(searchInput, suggestions);

  // City heading
  const cityTitle = document.createElement('h2');
  cityTitle.className = 'weather-city';

  // Loading message
  const loading = document.createElement('div');
  loading.className = 'weather-loading';
  loading.textContent = 'Loading weather...';

  // Weather result
  const result = document.createElement('div');
  result.className = 'weather-result';

  container.append(
    search,
    cityTitle,
    loading,
    result,
  );

  block.replaceChildren(container);

  let searchTimeout;
  let searchRequestId = 0;
  let weatherRequestId = 0;

  // Load weather for selected city
  async function loadWeather(location) {
    weatherRequestId += 1;
    const requestId = weatherRequestId;

    loading.textContent = 'Loading weather...';
    loading.classList.remove('weather-error');
    loading.hidden = false;

    suggestions.replaceChildren();

    try {
      const weather = await getWeather(
        location.latitude,
        location.longitude,
      );

      // Ignore outdated weather responses
      if (requestId !== weatherRequestId) return;

      const { current } = weather;

      const description = getWeatherDescription(
        current.weather_code,
      );

      const icon = getWeatherIcon(
        current.weather_code,
        current.is_day,
      );

      // Weather main section
      const main = document.createElement('div');
      main.className = 'weather-main';

      const weatherIcon = document.createElement('div');
      weatherIcon.className = 'weather-icon';
      weatherIcon.textContent = icon;

      const temperature = document.createElement('div');
      temperature.className = 'weather-temperature';
      temperature.textContent = `${Math.round(current.temperature_2m)}°C`;

      const condition = document.createElement('div');
      condition.className = 'weather-description';
      condition.textContent = description;

      const locationName = document.createElement('div');
      locationName.className = 'weather-location';
      locationName.textContent = `${location.name}, ${location.country}`;

      main.append(
        weatherIcon,
        temperature,
        condition,
        locationName,
      );

      // Weather details
      const details = document.createElement('div');
      details.className = 'weather-details';

      details.append(
        createDetail(
          'Feels Like',
          `${Math.round(current.apparent_temperature)}°C`,
        ),
        createDetail(
          'Humidity',
          `${current.relative_humidity_2m}%`,
        ),
        createDetail(
          'Wind Speed',
          `${current.wind_speed_10m} km/h`,
        ),
      );

      result.replaceChildren(main, details);

      cityTitle.textContent = location.name;
      searchInput.value = location.name;

      loading.hidden = true;

    } catch (error) {
      if (requestId !== weatherRequestId) return;
      loading.textContent = error.message;
      loading.classList.add('weather-error');
      loading.hidden = false;
    }
  }

  // Search cities as visitor types
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);

    const query = searchInput.value.trim();
    searchRequestId += 1;
    const requestId = searchRequestId;

    suggestions.replaceChildren();

    if (query.length < 2) return;

    searchTimeout = setTimeout(async () => {
      const message = document.createElement('div');
      message.className = 'weather-suggestion-message';
      message.textContent = 'Searching cities...';
      suggestions.append(message);

      try {
        const cities = await searchCities(query);

        // Ignore outdated search responses
        if (requestId !== searchRequestId) return;

        suggestions.replaceChildren();

        if (!cities.length) {
          const empty = document.createElement('div');
          empty.className = 'weather-suggestion-message';
          empty.textContent = 'No cities found.';
          suggestions.append(empty);
          return;
        }

        cities.forEach((cityOption) => {
          suggestions.append(
            createSuggestion(cityOption, (selectedCity) => {
              searchRequestId += 1;
              searchInput.value = selectedCity.name;
              loadWeather(selectedCity);
            }),
          );
        });
      } catch (error) {
        if (requestId !== searchRequestId) return;

        suggestions.replaceChildren();

        const errorMessage = document.createElement('div');
        errorMessage.className = 'weather-suggestion-message';
        errorMessage.textContent = 'Unable to search cities.';

        suggestions.append(errorMessage);
      }
    }, 300);
  });

  // Close suggestions when clicking outside
  document.addEventListener('click', (event) => {
    if (!search.contains(event.target)) {
      suggestions.replaceChildren();
    }
  });

  // Load default authored city
  async function initializeWeather() {
    try {
      const location = await getCityCoordinates(city);

      await loadWeather(location);
    } catch (error) {
      loading.textContent = error.message;
      loading.classList.add('weather-error');
    }
  }

  initializeWeather();
}

import store from '../store/store.js';
import { setSelectedCity } from '../store/uiSlice.js';
import workerFacade from '../services/workerFacade.js';
import { handleLogout } from './renderAuth.js';

// Variables para mantener el estado anterior
let previousState = null;

// Inicializar el dashboard
export function initDashboard() {
    // Agregar listener al botón de logout
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', handleLogout);

    // Suscribirse a cambios en el store (Patrón Observer)
    store.subscribe(() => {
        const state = store.getState();
        
        // Renderizar solo si hay cambios
        if (JSON.stringify(state) !== JSON.stringify(previousState)) {
            renderUserInfo(state);
            renderCitiesList(state);
            renderWeatherInfo(state);
            renderNotifications(state);
            
            previousState = JSON.parse(JSON.stringify(state));
        }
    });

    // Renderizar estado inicial
    const state = store.getState();
    renderUserInfo(state);
    renderCitiesList(state);
    renderWeatherInfo(state);
}

// Renderizar información del usuario
function renderUserInfo(state) {
    const userInfoDiv = document.getElementById('user-info');
    
    if (state.auth.user) {
        userInfoDiv.innerHTML = `
            <span>Bienvenido, ${state.auth.user.firstName || state.auth.user.username}</span>
        `;
    }
}

// Renderizar lista de ciudades
function renderCitiesList(state) {
    const citiesListDiv = document.getElementById('cities-list');
    const locations = state.locations.locations;
    
    if (locations.length === 0) {
        citiesListDiv.innerHTML = '<p>No hay ciudades guardadas</p>';
        return;
    }

    citiesListDiv.innerHTML = locations.map(location => `
        <div class="city-item" data-city="${location.name}" data-lat="${location.lat}" data-lon="${location.lon}">
            <strong>${location.name}</strong>
            ${state.ui.selectedCity === location.name ? ' ✓' : ''}
        </div>
    `).join('');

    // Agregar listeners a cada ciudad
    const cityItems = citiesListDiv.querySelectorAll('.city-item');
    cityItems.forEach(item => {
        item.addEventListener('click', () => {
            const cityName = item.dataset.city;
            const lat = parseFloat(item.dataset.lat);
            const lon = parseFloat(item.dataset.lon);
            
            // Actualizar ciudad seleccionada
            store.dispatch(setSelectedCity(cityName));
            
            // Si no tenemos datos de clima para esta ciudad, solicitarlos
            if (!state.weather.weatherCache[cityName]) {
                workerFacade.addCityToQueue(cityName, lat, lon);
            }
        });
    });
}

// Renderizar información del clima
function renderWeatherInfo(state) {
    const weatherInfoDiv = document.getElementById('weather-info');
    const loadingDiv = document.getElementById('loading');
    const selectedCity = state.ui.selectedCity;

    // Mostrar loading si está cargando
    if (state.ui.status === 'loading') {
        loadingDiv.style.display = 'block';
        weatherInfoDiv.innerHTML = '';
        return;
    } else {
        loadingDiv.style.display = 'none';
    }

    // Si no hay ciudad seleccionada
    if (!selectedCity) {
        weatherInfoDiv.innerHTML = '<p>Selecciona una ciudad para ver el clima</p>';
        return;
    }

    // Obtener datos del clima del caché
    const weatherData = state.weather.weatherCache[selectedCity];

    if (!weatherData) {
        weatherInfoDiv.innerHTML = '<p>Cargando datos del clima...</p>';
        return;
    }

    // Renderizar tarjeta del clima
    weatherInfoDiv.innerHTML = `
        <div class="weather-card">
            <h3>${selectedCity}</h3>
            <div class="weather-main">
                <div class="temperature">${weatherData.temperature}°C</div>
                <div class="description">${weatherData.description}</div>
            </div>
            <div class="weather-data">
                <div class="weather-item">
                    <strong>Humedad</strong>
                    <span>${weatherData.humidity}%</span>
                </div>
                <div class="weather-item">
                    <strong>Viento</strong>
                    <span>${weatherData.windSpeed} km/h</span>
                </div>
                <div class="weather-item">
                    <strong>Última actualización</strong>
                    <span>${new Date(weatherData.timestamp).toLocaleTimeString()}</span>
                </div>
            </div>
        </div>
    `;
}

// Renderizar notificaciones
function renderNotifications(state) {
    const notificationsDiv = document.getElementById('notifications');
    const notifications = state.ui.notifications;

    if (notifications.length === 0) {
        notificationsDiv.innerHTML = '';
        return;
    }

    // Mostrar solo las últimas 3 notificaciones
    const recentNotifications = notifications.slice(-3);

    notificationsDiv.innerHTML = recentNotifications.map(notif => `
        <div class="notification ${notif.type}">
            ${notif.message}
        </div>
    `).join('');

    // Auto-remover notificaciones después de 5 segundos
    setTimeout(() => {
        import('../store/uiSlice.js').then(({ clearNotifications }) => {
            store.dispatch(clearNotifications());
        });
    }, 5000);
}
import apiService from '../services/apiService.js';
import { setLocations } from '../store/locationsSlice.js';
import { setSelectedCity } from '../store/uiSlice.js';
import store from '../store/store.js';
import workerFacade from '../services/workerFacade.js';
import NotificationFactory from '../patterns/factory/NotificationFactory.js';
import { addNotification } from '../store/uiSlice.js';

// Inicializar la interfaz de autenticación
export function initAuth() {
    const loginForm = document.getElementById('login-form');
    
    // Agregar listener al formulario de login
    loginForm.addEventListener('submit', handleLogin);
}

// Manejar el evento de login (Promesas Anidadas)
async function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('auth-error');
    
    // Limpiar errores previos
    errorDiv.textContent = '';

    try {
        // FETCH 1: Login del usuario
        const authData = await apiService.login(username, password);
        
        console.log('Login exitoso:', authData);

        // PROMESA ANIDADA - FETCH 2: Cargar preferencias (posts simulan ciudades guardadas)
        const posts = await apiService.get(`/users/${authData.id}/posts`);
        
        console.log('Posts obtenidos:', posts);

        // Transformar posts en ciudades (simulación)
        // Siempre cargar 5 ciudades principales de Colombia
        const cities = getColombiaCities();
        
        // Despachar ciudades al store (Acción Plana)
        store.dispatch(setLocations(cities));
        
        // Seleccionar la primera ciudad
        if (cities.length > 0) {
            store.dispatch(setSelectedCity(cities[0].name));
            
            // PROMESA ANIDADA - FETCH 3: Pre-cargar clima de la primera ciudad
            // Usamos el workerFacade para encolar la petición
            workerFacade.addCityToQueue(cities[0].name, cities[0].lat, cities[0].lon);
        }

        // Mostrar dashboard y ocultar login
        showDashboard();
        
    } catch (error) {
        // Manejar errores con Factory
        console.error('Error en login:', error);
        errorDiv.textContent = error.message || 'Error al iniciar sesión';
        
        const notif = NotificationFactory.create('error', error.message);
        store.dispatch(addNotification(notif));
    }
}

// Obtener ciudades de Colombia (siempre las mismas 5)
function getColombiaCities() {
    // Ciudades de Colombia con coordenadas reales
    const colombianCities = [
        { id: 1, name: 'Bogotá', lat: 4.7110, lon: -74.0721 },
        { id: 2, name: 'Medellín', lat: 6.2476, lon: -75.5658 },
        { id: 3, name: 'Cali', lat: 3.4516, lon: -76.5320 },
        { id: 4, name: 'Pasto', lat: 1.2136, lon: -77.2811 },
        { id: 5, name: 'Cartagena', lat: 10.3910, lon: -75.4794 }
    ];

    return colombianCities;
}

// Mostrar dashboard y ocultar login
function showDashboard() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
}

// Función para cerrar sesión
export function handleLogout() {
    // Importar acción de logout
    import('../store/authSlice.js').then(({ setLogout }) => {
        store.dispatch(setLogout());
        
        // Limpiar otros slices
        import('../store/weatherSlice.js').then(({ clearCache }) => {
            store.dispatch(clearCache());
        });
        
        import('../store/uiSlice.js').then(({ clearNotifications }) => {
            store.dispatch(clearNotifications());
        });
        
        // Mostrar login y ocultar dashboard
        document.getElementById('auth-section').style.display = 'flex';
        document.getElementById('dashboard').style.display = 'none';
    });
}
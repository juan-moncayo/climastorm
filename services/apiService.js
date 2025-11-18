import store from '../store/store.js';
import { setLoginSuccess } from '../store/authSlice.js';

// Patrón Singleton - Una sola instancia de ApiService
class ApiService {
    constructor() {
        // Evitar múltiples instancias
        if (ApiService.instance) {
            return ApiService.instance;
        }
        
        this.baseUrl = 'https://dummyjson.com';
        this.weatherUrl = 'https://api.open-meteo.com/v1';
        this.token = null;
        
        ApiService.instance = this;
    }

    // Establecer el token de autenticación
    setToken(token) {
        this.token = token;
    }

    // Obtener el token actual
    getToken() {
        return this.token;
    }

    // Método de login - retorna una promesa
    async login(username, password) {
        try {
            const response = await fetch(`${this.baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (!response.ok) {
                throw new Error('Credenciales incorrectas');
            }

            const data = await response.json();
            
            // Guardar token en el Singleton
            this.setToken(data.accessToken);
            
            // Despachar acción de Redux (síncrona)
            store.dispatch(setLoginSuccess({
                user: {
                    id: data.id,
                    username: data.username,
                    firstName: data.firstName
                },
                token: data.accessToken
            }));

            return data;
        } catch (error) {
            throw error;
        }
    }

    // Obtener datos genéricos con autenticación
    async get(endpoint) {
        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (!response.ok) {
                throw new Error('Error al obtener datos');
            }

            return await response.json();
        } catch (error) {
            throw error;
        }
    }

    // Obtener datos del clima desde OpenMeteo (no requiere auth)
    async getWeather(lat, lon) {
        try {
            const url = `${this.weatherUrl}/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
            
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error('Error al obtener clima');
            }

            return await response.json();
        } catch (error) {
            throw error;
        }
    }

    // Obtener nombre de ciudad desde coordenadas (geocoding inverso)
    async reverseGeocode(lat, lon) {
        try {
            const url = `https://geocoding-api.open-meteo.com/v1/search?latitude=${lat}&longitude=${lon}&count=1`;
            
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error('Error en geolocalización');
            }

            const data = await response.json();
            return data.results && data.results.length > 0 ? data.results[0].name : 'Desconocido';
        } catch (error) {
            throw error;
        }
    }
}

// Exportar la instancia única (Singleton)
const apiService = new ApiService();
export default apiService;
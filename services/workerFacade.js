import store from '../store/store.js';
import { setWeatherData } from '../store/weatherSlice.js';
import { addNotification, setLoading } from '../store/uiSlice.js';
import NotificationFactory from '../patterns/factory/NotificationFactory.js';

// Patrón Facade - Oculta la complejidad de los Workers
class WorkerFacade {
    constructor() {
        // Crear instancias de los workers
        this.dataWorker = new Worker('./workers/data.worker.js', { type: 'module' });
        this.utilityWorker = new Worker('./workers/utility.worker.js', { type: 'module' });

        // Escuchar mensajes del data worker (Patrón Observer - Workers como Sujetos)
        this.dataWorker.onmessage = (e) => this.handleDataWorkerMessage(e);
        
        // Escuchar mensajes del utility worker (Patrón Observer - Workers como Sujetos)
        this.utilityWorker.onmessage = (e) => this.handleUtilityWorkerMessage(e);

        // Manejar errores de los workers
        this.dataWorker.onerror = (error) => {
            console.error('Error en data worker:', error);
            const notif = NotificationFactory.create('error', 'Error en el procesamiento de datos');
            store.dispatch(addNotification(notif));
        };

        this.utilityWorker.onerror = (error) => {
            console.error('Error en utility worker:', error);
            const notif = NotificationFactory.create('error', 'Error en utilidades');
            store.dispatch(addNotification(notif));
        };

        // Patrón Observer - Observar cambios en el store para disparar Worker 4
        this.previousSelectedCity = null;
        this.observeStore();
    }

    // Patrón Observer - Observar el store de Redux para cambios en selectedCity
    observeStore() {
        store.subscribe(() => {
            const state = store.getState();
            const currentCity = state.ui.selectedCity;
            
            // Si cambió la ciudad seleccionada
            if (currentCity && currentCity !== this.previousSelectedCity) {
                this.previousSelectedCity = currentCity;
                
                // Obtener datos del clima de esa ciudad
                const weatherData = state.weather.weatherCache[currentCity];
                
                // Si hay datos del clima, buscar imagen según la condición meteorológica
                if (weatherData && weatherData.description) {
                    console.log(`Ciudad seleccionada cambió a: ${currentCity}, buscando imagen para: ${weatherData.description}`);
                    this.getBackgroundImage(weatherData.description);
                }
            }
        });
    }

    // Agregar ciudad a la cola de peticiones (Worker 1)
    addCityToQueue(cityName, lat, lon) {
        store.dispatch(setLoading(true));
        this.dataWorker.postMessage({
            type: 'ENQUEUE',
            payload: { city: cityName, lat, lon }
        });
    }

    // Obtener historial de clima (Worker 2)
    getHistory(city, lat, lon, strategy = 'DAILY') {
        store.dispatch(setLoading(true));
        this.dataWorker.postMessage({
            type: 'GET_HISTORY',
            payload: { city, lat, lon, strategy }
        });
    }

    // Geolocalización inversa (Worker 3)
    findMe(lat, lon) {
        this.utilityWorker.postMessage({
            type: 'GEO_REVERSE',
            payload: { lat, lon }
        });
    }

    // Buscar imagen de fondo según condición climática (Worker 4)
    getBackgroundImage(weatherCondition) {
        this.utilityWorker.postMessage({
            type: 'GET_IMAGE',
            payload: { query: weatherCondition }
        });
    }

    // Manejar mensajes del data worker
    handleDataWorkerMessage(event) {
        const { type, payload } = event.data;

        switch (type) {
            case 'WEATHER_DATA':
                // Despachar datos del clima al store
                store.dispatch(setWeatherData({
                    city: payload.city,
                    data: payload.data
                }));
                store.dispatch(setLoading(false));
                
                const notif = NotificationFactory.create('success', `Datos de ${payload.city} actualizados`);
                store.dispatch(addNotification(notif));
                break;

            case 'HISTORY_DATA':
                // Datos históricos recibidos
                console.log('Historial recibido:', payload);
                store.dispatch(setLoading(false));
                
                const historyNotif = NotificationFactory.create('info', `Historial de ${payload.city} cargado: ${payload.period}`);
                store.dispatch(addNotification(historyNotif));
                break;

            case 'ERROR':
                store.dispatch(setLoading(false));
                const errorNotif = NotificationFactory.create('error', payload.message);
                store.dispatch(addNotification(errorNotif));
                break;

            case 'QUEUE_STATUS':
                // Información sobre el estado de la cola
                console.log(payload.message);
                break;
        }
    }

    // Manejar mensajes del utility worker
    handleUtilityWorkerMessage(event) {
        const { type, payload } = event.data;

        switch (type) {
            case 'CITY_NAME':
                // Nombre de ciudad encontrado por geolocalización
                console.log('Ciudad encontrada:', payload.city);
                const notif = NotificationFactory.create('success', `Ubicación detectada: ${payload.city}`);
                store.dispatch(addNotification(notif));
                break;

            case 'IMAGE_URL':
                // URL de imagen de fondo recibida
                console.log('Imagen encontrada para:', payload.query, '- URL:', payload.url);
                
                // Actualizar el fondo del weather panel
                const weatherPanel = document.querySelector('.weather-panel');
                if (weatherPanel) {
                    weatherPanel.style.backgroundImage = `linear-gradient(rgba(255,255,255,0.9), rgba(255,255,255,0.9)), url(${payload.url})`;
                    weatherPanel.style.backgroundSize = 'cover';
                    weatherPanel.style.backgroundPosition = 'center';
                }
                break;

            case 'ERROR':
                const errorNotif = NotificationFactory.create('error', payload.message);
                store.dispatch(addNotification(errorNotif));
                break;
        }
    }

    // Limpiar workers al cerrar la app
    terminate() {
        this.dataWorker.terminate();
        this.utilityWorker.terminate();
    }
}

// Exportar instancia única del Facade (Patrón Singleton implícito)
const workerFacade = new WorkerFacade();
export default workerFacade;
// Worker para manejar peticiones de datos del clima y cola de peticiones

// Cola de peticiones (Worker 1)
let requestQueue = [];
let isProcessing = false;

// Estrategias inline (sin imports externos - Patrón Strategy)
const strategies = {
    'DAILY': {
        name: 'DAILY',
        process: (apiData) => {
            if (!apiData || !apiData.daily) {
                return { error: 'Datos no disponibles' };
            }

            const daily = apiData.daily;
            const lastSevenDays = {
                dates: daily.time.slice(-7),
                temperatures: daily.temperature_2m_max.slice(-7),
                minTemperatures: daily.temperature_2m_min.slice(-7)
            };

            const avgTemp = lastSevenDays.temperatures.reduce((a, b) => a + b, 0) / lastSevenDays.temperatures.length;

            return {
                strategy: 'DAILY',
                period: 'Últimos 7 días',
                data: lastSevenDays,
                summary: {
                    averageTemp: avgTemp.toFixed(1),
                    maxTemp: Math.max(...lastSevenDays.temperatures),
                    minTemp: Math.min(...lastSevenDays.minTemperatures)
                }
            };
        }
    },
    'MONTHLY': {
        name: 'MONTHLY',
        process: (apiData) => {
            if (!apiData || !apiData.daily) {
                return { error: 'Datos no disponibles' };
            }

            const daily = apiData.daily;
            const lastThirtyDays = {
                dates: daily.time.slice(-30),
                temperatures: daily.temperature_2m_max.slice(-30),
                minTemperatures: daily.temperature_2m_min.slice(-30),
                precipitation: daily.precipitation_sum ? daily.precipitation_sum.slice(-30) : []
            };

            const avgTemp = lastThirtyDays.temperatures.reduce((a, b) => a + b, 0) / lastThirtyDays.temperatures.length;
            const totalPrecipitation = lastThirtyDays.precipitation.reduce((a, b) => a + b, 0);

            return {
                strategy: 'MONTHLY',
                period: 'Últimos 30 días',
                data: lastThirtyDays,
                summary: {
                    averageTemp: avgTemp.toFixed(1),
                    maxTemp: Math.max(...lastThirtyDays.temperatures),
                    minTemp: Math.min(...lastThirtyDays.minTemperatures),
                    totalPrecipitation: totalPrecipitation.toFixed(1),
                    daysAnalyzed: lastThirtyDays.dates.length
                }
            };
        }
    }
};

// Escuchar mensajes del hilo principal
self.onmessage = async (event) => {
    const { type, payload } = event.data;

    switch (type) {
        case 'ENQUEUE':
            // Agregar ciudad a la cola
            handleEnqueue(payload);
            break;

        case 'GET_HISTORY':
            // Obtener datos históricos
            await handleHistory(payload);
            break;

        default:
            console.log('Tipo de mensaje desconocido:', type);
    }
};

// Worker 1: Manejar cola de peticiones (Rate Limiter)
function handleEnqueue(payload) {
    const { city, lat, lon } = payload;
    
    // Agregar a la cola
    requestQueue.push({ city, lat, lon });
    
    // Enviar estado de la cola
    self.postMessage({
        type: 'QUEUE_STATUS',
        payload: {
            message: `${city} agregado a la cola. Ciudades en espera: ${requestQueue.length}`
        }
    });

    // Procesar cola si no está procesando
    if (!isProcessing) {
        processQueue();
    }
}

// Procesar la cola con delay de 2 segundos entre peticiones
async function processQueue() {
    if (requestQueue.length === 0) {
        isProcessing = false;
        return;
    }

    isProcessing = true;

    // Tomar el primer elemento de la cola
    const { city, lat, lon } = requestQueue.shift();

    try {
        // Hacer petición del clima
        const weatherData = await fetchWeather(lat, lon);
        
        // Enviar datos al hilo principal
        self.postMessage({
            type: 'WEATHER_DATA',
            payload: {
                city: city,
                data: weatherData
            }
        });

    } catch (error) {
        // Enviar error al hilo principal
        self.postMessage({
            type: 'ERROR',
            payload: {
                message: `Error al obtener clima de ${city}: ${error.message}`
            }
        });
    }

    // Esperar 2 segundos antes de procesar la siguiente (evitar 429)
    setTimeout(() => {
        processQueue();
    }, 2000);
}

// Función para hacer fetch del clima
async function fetchWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
        throw new Error('Error en la API de clima');
    }

    const data = await response.json();
    
    // Convertir código de clima a descripción simple
    const weatherDescription = getWeatherDescription(data.current.weather_code);
    
    return {
        temperature: data.current.temperature_2m,
        humidity: data.current.relative_humidity_2m,
        windSpeed: data.current.wind_speed_10m,
        description: weatherDescription,
        weatherCode: data.current.weather_code,
        timestamp: data.current.time
    };
}

// Worker 2: Obtener y procesar datos históricos
async function handleHistory(payload) {
    const { city, lat, lon, strategy } = payload;

    try {
        // Calcular fechas (último año)
        const endDate = new Date();
        const startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 1);

        const startStr = startDate.toISOString().split('T')[0];
        const endStr = endDate.toISOString().split('T')[0];

        // Fetch de datos históricos
        const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${startStr}&end_date=${endStr}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Error al obtener datos históricos');
        }

        const data = await response.json();

        // Aplicar estrategia seleccionada (Patrón Strategy)
        const selectedStrategy = strategies[strategy] || strategies['DAILY'];
        const processedData = selectedStrategy.process(data);

        // Enviar resultado al hilo principal
        self.postMessage({
            type: 'HISTORY_DATA',
            payload: {
                city: city,
                ...processedData
            }
        });

    } catch (error) {
        self.postMessage({
            type: 'ERROR',
            payload: {
                message: `Error al procesar historial de ${city}: ${error.message}`
            }
        });
    }
}

// Función auxiliar para convertir códigos de clima a descripciones
function getWeatherDescription(code) {
    // Códigos WMO Weather interpretation
    const weatherCodes = {
        0: 'Despejado',
        1: 'Mayormente despejado',
        2: 'Parcialmente nublado',
        3: 'Nublado',
        45: 'Niebla',
        48: 'Niebla con escarcha',
        51: 'Llovizna ligera',
        53: 'Llovizna moderada',
        55: 'Llovizna intensa',
        61: 'Lluvia ligera',
        63: 'Lluvia moderada',
        65: 'Lluvia intensa',
        71: 'Nieve ligera',
        73: 'Nieve moderada',
        75: 'Nieve intensa',
        77: 'Granizo',
        80: 'Chubascos ligeros',
        81: 'Chubascos moderados',
        82: 'Chubascos intensos',
        85: 'Chubascos de nieve ligeros',
        86: 'Chubascos de nieve intensos',
        95: 'Tormenta',
        96: 'Tormenta con granizo ligero',
        99: 'Tormenta con granizo intenso'
    };

    return weatherCodes[code] || 'Desconocido';
}
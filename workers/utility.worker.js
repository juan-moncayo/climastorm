// Worker para utilidades: geolocalización inversa y búsqueda de imágenes

// Escuchar mensajes del hilo principal
self.onmessage = async (event) => {
    const { type, payload } = event.data;

    switch (type) {
        case 'GEO_REVERSE':
            // Worker 3: Geolocalización inversa
            await handleGeoReverse(payload);
            break;

        case 'GET_IMAGE':
            // Worker 4: Búsqueda de imagen de fondo
            await handleGetImage(payload);
            break;

        default:
            console.log('Tipo de mensaje desconocido:', type);
    }
};

// Worker 3: Convertir coordenadas en nombre de ciudad
async function handleGeoReverse(payload) {
    const { lat, lon } = payload;

    try {
        // API de geocoding de OpenMeteo
        const url = `https://geocoding-api.open-meteo.com/v1/search?latitude=${lat}&longitude=${lon}&count=1`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Error en geolocalización inversa');
        }

        const data = await response.json();
        
        let cityName = 'Desconocido';
        if (data.results && data.results.length > 0) {
            cityName = data.results[0].name;
        }

        // Enviar nombre de ciudad al hilo principal
        self.postMessage({
            type: 'CITY_NAME',
            payload: {
                city: cityName,
                lat: lat,
                lon: lon
            }
        });

    } catch (error) {
        self.postMessage({
            type: 'ERROR',
            payload: {
                message: `Error en geolocalización: ${error.message}`
            }
        });
    }
}

// Worker 4: Buscar imagen según condición del clima
async function handleGetImage(payload) {
    const { query } = payload;

    try {
        // Usando Unsplash API (versión demo sin API key - limitada)
        // Para producción necesitarías una API key real
        const unsplashUrl = `https://source.unsplash.com/1600x900/?${encodeURIComponent(query)}`;
        
        // En este caso solo retornamos la URL construida
        // La imagen se cargará cuando se use en un <img> tag
        self.postMessage({
            type: 'IMAGE_URL',
            payload: {
                url: unsplashUrl,
                query: query
            }
        });

    } catch (error) {
        self.postMessage({
            type: 'ERROR',
            payload: {
                message: `Error al buscar imagen: ${error.message}`
            }
        });
    }
}
// Patrón Strategy - Estrategia para procesar datos diarios
class DailyStrategy {
    constructor() {
        this.name = 'DAILY';
    }

    // Procesar datos de la API y retornar resumen diario
    process(apiData) {
        // apiData viene del historial de OpenMeteo
        if (!apiData || !apiData.daily) {
            return { error: 'Datos no disponibles' };
        }

        const daily = apiData.daily;
        
        // Obtener los últimos 7 días
        const lastSevenDays = {
            dates: daily.time.slice(-7),
            temperatures: daily.temperature_2m_max.slice(-7),
            minTemperatures: daily.temperature_2m_min.slice(-7)
        };

        // Calcular promedio
        const avgTemp = lastSevenDays.temperatures.reduce((a, b) => a + b, 0) / lastSevenDays.temperatures.length;

        return {
            strategy: this.name,
            period: 'Últimos 7 días',
            data: lastSevenDays,
            summary: {
                averageTemp: avgTemp.toFixed(1),
                maxTemp: Math.max(...lastSevenDays.temperatures),
                minTemp: Math.min(...lastSevenDays.minTemperatures)
            }
        };
    }
}

export default DailyStrategy;
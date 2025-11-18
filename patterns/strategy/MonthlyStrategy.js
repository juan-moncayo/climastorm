// Patrón Strategy - Estrategia para procesar datos mensuales
class MonthlyStrategy {
    constructor() {
        this.name = 'MONTHLY';
    }

    // Procesar datos de la API y retornar resumen mensual
    process(apiData) {
        // apiData viene del historial de OpenMeteo
        if (!apiData || !apiData.daily) {
            return { error: 'Datos no disponibles' };
        }

        const daily = apiData.daily;
        
        // Agrupar por mes (tomamos los últimos 30 días para simplificar)
        const lastThirtyDays = {
            dates: daily.time.slice(-30),
            temperatures: daily.temperature_2m_max.slice(-30),
            minTemperatures: daily.temperature_2m_min.slice(-30),
            precipitation: daily.precipitation_sum ? daily.precipitation_sum.slice(-30) : []
        };

        // Calcular estadísticas mensuales
        const avgTemp = lastThirtyDays.temperatures.reduce((a, b) => a + b, 0) / lastThirtyDays.temperatures.length;
        const totalPrecipitation = lastThirtyDays.precipitation.reduce((a, b) => a + b, 0);

        return {
            strategy: this.name,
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

export default MonthlyStrategy;
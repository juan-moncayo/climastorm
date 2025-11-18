import { createSlice } from 'https://cdn.jsdelivr.net/npm/@reduxjs/toolkit@2.0.1/+esm';

// Slice para el caché de datos del clima
const weatherSlice = createSlice({
    name: 'weather',
    initialState: {
        weatherCache: {} // { 'London': { temperature, humidity, description, ... } }
    },
    reducers: {
        // Actualizar datos del clima para una ciudad
        setWeatherData: (state, action) => {
            const { city, data } = action.payload;
            state.weatherCache[city] = data;
        },
        // Limpiar el caché
        clearCache: (state) => {
            state.weatherCache = {};
        }
    }
});

export const { setWeatherData, clearCache } = weatherSlice.actions;
export default weatherSlice.reducer;
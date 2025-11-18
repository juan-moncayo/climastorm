import { configureStore } from 'https://cdn.jsdelivr.net/npm/@reduxjs/toolkit@2.0.1/+esm';
import authReducer from './authSlice.js';
import locationsReducer from './locationsSlice.js';
import weatherReducer from './weatherSlice.js';
import uiReducer from './uiSlice.js';

// Configuración del store de Redux
const store = configureStore({
    reducer: {
        auth: authReducer,
        locations: locationsReducer,
        weather: weatherReducer,
        ui: uiReducer
    }
});

export default store;
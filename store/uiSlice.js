import { createSlice } from 'https://cdn.jsdelivr.net/npm/@reduxjs/toolkit@2.0.1/+esm';

// Slice para controlar el estado de la UI
const uiSlice = createSlice({
    name: 'ui',
    initialState: {
        selectedCity: null,
        status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
        error: null,
        notifications: [] // Array de notificaciones
    },
    reducers: {
        // Seleccionar una ciudad
        setSelectedCity: (state, action) => {
            state.selectedCity = action.payload;
        },
        // Establecer estado de carga
        setLoading: (state, action) => {
            state.status = action.payload ? 'loading' : 'idle';
        },
        // Establecer error
        setError: (state, action) => {
            state.error = action.payload;
            state.status = 'failed';
        },
        // Agregar notificación
        addNotification: (state, action) => {
            state.notifications.push(action.payload);
        },
        // Remover notificación
        removeNotification: (state, action) => {
            state.notifications = state.notifications.filter(
                notif => notif.id !== action.payload
            );
        },
        // Limpiar notificaciones
        clearNotifications: (state) => {
            state.notifications = [];
        }
    }
});

export const { 
    setSelectedCity, 
    setLoading, 
    setError, 
    addNotification, 
    removeNotification,
    clearNotifications 
} = uiSlice.actions;

export default uiSlice.reducer;
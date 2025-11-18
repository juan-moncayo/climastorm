import { createSlice } from 'https://cdn.jsdelivr.net/npm/@reduxjs/toolkit@2.0.1/+esm';

// Slice para manejar las ciudades guardadas por el usuario
const locationsSlice = createSlice({
    name: 'locations',
    initialState: {
        locations: [] // Array de ciudades: [{ id, name, lat, lon }]
    },
    reducers: {
        // Establecer todas las ubicaciones
        setLocations: (state, action) => {
            state.locations = action.payload;
        },
        // Agregar una nueva ubicación
        addLocation: (state, action) => {
            state.locations.push(action.payload);
        },
        // Eliminar una ubicación
        removeLocation: (state, action) => {
            state.locations = state.locations.filter(
                loc => loc.id !== action.payload
            );
        }
    }
});

export const { setLocations, addLocation, removeLocation } = locationsSlice.actions;
export default locationsSlice.reducer;
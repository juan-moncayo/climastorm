import { createSlice } from 'https://cdn.jsdelivr.net/npm/@reduxjs/toolkit@2.0.1/+esm';

// Slice para manejar la autenticación del usuario
const authSlice = createSlice({
    name: 'auth',
    initialState: {
        user: null,
        token: null,
        status: 'idle' // 'idle' | 'loading' | 'succeeded' | 'failed'
    },
    reducers: {
        // Acción cuando el login es exitoso
        setLoginSuccess: (state, action) => {
            state.user = action.payload.user;
            state.token = action.payload.token;
            state.status = 'succeeded';
        },
        // Acción para cerrar sesión
        setLogout: (state) => {
            state.user = null;
            state.token = null;
            state.status = 'idle';
        },
        // Acción para establecer estado de carga
        setLoading: (state) => {
            state.status = 'loading';
        }
    }
});

export const { setLoginSuccess, setLogout, setLoading } = authSlice.actions;
export default authSlice.reducer;
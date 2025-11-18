import store from './store/store.js';
import { initAuth } from './ui/renderAuth.js';
import { initDashboard } from './ui/renderDashboard.js';

// Punto de entrada de la aplicación
function init() {
    console.log('Iniciando ClimaStorm...');
    
    // Inicializar la interfaz de autenticación
    initAuth();
    
    // Inicializar el dashboard
    initDashboard();
    
    // Suscribirse al store para observar cambios (Patrón Observer)
    store.subscribe(() => {
        const state = store.getState();
        
        // Log del estado para debugging (opcional)
        // console.log('Estado actualizado:', state);
    });
    
    console.log('ClimaStorm iniciado correctamente');
}

// Ejecutar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
// Patrón Factory - Crea objetos de notificación estandarizados
class NotificationFactory {
    // Método estático para crear notificaciones
    static create(type, message) {
        // Generar ID único simple
        const id = Date.now() + Math.random().toString(36).substr(2, 9);
        
        // Crear objeto de notificación estandarizado
        return {
            id: id,
            type: type, // 'success', 'error', 'warning', 'info'
            message: message,
            timestamp: new Date().toISOString()
        };
    }

    // Método para crear notificación de éxito
    static success(message) {
        return this.create('success', message);
    }

    // Método para crear notificación de error
    static error(message) {
        return this.create('error', message);
    }

    // Método para crear notificación de advertencia
    static warning(message) {
        return this.create('warning', message);
    }

    // Método para crear notificación informativa
    static info(message) {
        return this.create('info', message);
    }
}

export default NotificationFactory;
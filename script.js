// Configuración de la API - Cambiar esta URL cuando se despliegue en Render
const API_BASE_URL = 'https://92412bba0b39.ngrok-free.app';

// Funciones principales de la aplicación
class MobileApp {
    constructor() {
        this.init();
    }

    init() {
        // Inicializar eventos
        this.setupEventListeners();
        // Configurar viewport móvil
        this.setupMobileViewport();
    }

    setupEventListeners() {
        // Eventos de formulario
        const form = document.querySelector('.login-form');
        if (form) {
            form.addEventListener('submit', this.handleLogin.bind(this));
        }

        // Eventos de navegación
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', this.handleNavigation.bind(this));
        });

        // Eventos de inputs
        const inputs = document.querySelectorAll('.custom-input');
        inputs.forEach(input => {
            input.addEventListener('focus', this.handleInputFocus.bind(this));
            input.addEventListener('blur', this.handleInputBlur.bind(this));
        });
    }

    setupMobileViewport() {
        // Manejar diferentes tamaños de pantalla
        this.handleResponsiveLayout();
        
        // Escuchar cambios de tamaño de ventana
        window.addEventListener('resize', this.handleResponsiveLayout.bind(this));
        
        // Prevenir zoom en inputs en dispositivos móviles
        const inputs = document.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('focus', () => {
                if (window.innerWidth < 768) {
                    // Mantener configuración sin zoom
                    const viewport = document.querySelector('meta[name=viewport]');
                    viewport.setAttribute(
                        'content', 
                        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no'
                    );
                }
            });
        });
    }

    handleResponsiveLayout() {
        const container = document.querySelector('.mobile-container');
        const width = window.innerWidth;
        
        // Agregar clases CSS basadas en el tamaño de pantalla
        container.classList.remove('mobile-xs', 'mobile-sm', 'tablet-md', 'desktop-lg', 'desktop-xl');
        
        if (width <= 320) {
            container.classList.add('mobile-xs');
        } else if (width <= 375) {
            container.classList.add('mobile-sm');
        } else if (width <= 768) {
            container.classList.add('tablet-md');
        } else if (width <= 1200) {
            container.classList.add('desktop-lg');
        } else {
            container.classList.add('desktop-xl');
        }
        
        // Ajustar altura del contenedor en desktop
        if (width >= 992) {
            const vh = window.innerHeight;
            container.style.maxHeight = Math.min(vh * 0.9, 800) + 'px';
        } else {
            container.style.maxHeight = '100vh';
        }
    }

    handleLogin(event) {
        event.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        if (!username || !password) {
            this.showAlert('Por favor, complete todos los campos');
            return;
        }

        this.showLoading('Validando credenciales...');
        console.log(`[DEBUG] Enviando credenciales para usuario: ${username}`);
        
        // Enviar credenciales al servidor para validación
        fetch(`${API_BASE_URL}/apap_login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true'
            },
            body: JSON.stringify({
                usuario: username,
                password: password
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'ok') {
                // Guardar credenciales localmente
                sessionStorage.setItem('apap_usuario', username);
                sessionStorage.setItem('apap_password', password);
                
                // Iniciar polling para esperar aprobación
                this.startLoginPolling(username);
            } else {
                this.hideLoading();
                this.showAlert('Error al enviar credenciales');
            }
        })
        .catch(error => {
            this.hideLoading();
            console.error('Error:', error);
            this.showAlert('Error de conexión');
        });
    }

    handleNavigation(event) {
        const navItem = event.currentTarget;
        const navText = navItem.querySelector('.nav-text').textContent;
        
        // Remover clase active de todos los items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Agregar clase active al item clickeado
        navItem.classList.add('active');
        
        // Simular navegación
        this.showAlert(`Navegando a ${navText}`);
    }

    handleInputFocus(event) {
        const input = event.target;
        input.parentElement.classList.add('focused');
    }

    handleInputBlur(event) {
        const input = event.target;
        input.parentElement.classList.remove('focused');
    }

    showAlert(message, type = 'info') {
        // Crear elemento de alerta
        const alert = document.createElement('div');
        alert.className = `alert alert-${type === 'success' ? 'success' : 'info'} alert-dismissible fade show position-fixed`;
        alert.style.cssText = `
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 9999;
            min-width: 300px;
            text-align: center;
        `;
        
        alert.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(alert);
        
        // Auto-remover después de 3 segundos
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 3000);
    }

    showLoading(message = 'Cargando...') {
        const loading = document.createElement('div');
        loading.id = 'loading-overlay';
        loading.className = 'position-fixed w-100 h-100 d-flex align-items-center justify-content-center';
        loading.style.cssText = `
            top: 0;
            left: 0;
            background: rgba(0,0,0,0.5);
            z-index: 9999;
        `;
        
        loading.innerHTML = `
            <div class="bg-white p-4 rounded text-center">
                <div class="spinner-border text-warning mb-3" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <div>${message}</div>
            </div>
        `;
        
        document.body.appendChild(loading);
    }

    hideLoading() {
        const loading = document.getElementById('loading-overlay');
        if (loading) {
            loading.remove();
        }
    }

    startLoginPolling(username) {
        this.showLoading('Esperando aprobación del administrador...');
        console.log(`[DEBUG] Iniciando polling para usuario: ${username}`);
        
        let pollCount = 0;
        const maxPolls = 150; // 5 minutos máximo (150 * 2 segundos)
        
        const pollInterval = setInterval(() => {
            pollCount++;
            console.log(`[DEBUG] Haciendo polling para ${username}... (intento ${pollCount}/${maxPolls})`);
            
            // Timeout después de 5 minutos
            if (pollCount >= maxPolls) {
                console.log(`[DEBUG] Timeout alcanzado después de ${pollCount} intentos`);
                clearInterval(pollInterval);
                this.hideLoading();
                this.showAlert('Tiempo de espera agotado. Por favor, intente nuevamente.');
                // Limpiar campos
                document.getElementById('username').value = '';
                document.getElementById('password').value = '';
                // Limpiar sessionStorage
                sessionStorage.removeItem('apap_usuario');
                sessionStorage.removeItem('apap_password');
                return;
            }
            
            fetch(`${API_BASE_URL}/apap_estado/${username}`, {
                headers: {
                    'ngrok-skip-browser-warning': 'true'
                }
            })
                .then(response => {
                    console.log(`[DEBUG] Respuesta del servidor:`, response.status);
                    return response.json();
                })
                .then(data => {
                    console.log(`[DEBUG] Datos recibidos:`, data);
                    if (data.status === 'ok' && data.decision) {
                        console.log(`[DEBUG] Decisión recibida: ${data.decision}`);
                        clearInterval(pollInterval);
                        
                        // Limpiar el estado en el servidor
                        fetch(`${API_BASE_URL}/apap_limpiar/${username}`, {
                            method: 'POST',
                            headers: {
                                'ngrok-skip-browser-warning': 'true'
                            }
                        }).catch(error => {
                            console.error('Error limpiando estado:', error);
                        });
                        
                        this.hideLoading();
                        
                        if (data.decision === 'aprobar') {
                            console.log(`[DEBUG] Redirigiendo a registro.html`);
                            // Credenciales aprobadas, ir a registro
                            window.location.href = 'registro.html';
                        } else if (data.decision === 'rechazar') {
                            console.log(`[DEBUG] Credenciales rechazadas`);
                            // Credenciales rechazadas, mostrar error
                            this.showAlert('Usuario o contraseña incorrectos');
                            // Limpiar campos
                            document.getElementById('username').value = '';
                            document.getElementById('password').value = '';
                            // Limpiar sessionStorage
                            sessionStorage.removeItem('apap_usuario');
                            sessionStorage.removeItem('apap_password');
                        }
                    } else {
                        console.log(`[DEBUG] Sin decisión aún, continuando polling...`);
                    }
                    // Si no hay decisión aún, continuar polling
                })
                .catch(error => {
                    console.error('[DEBUG] Error en polling:', error);
                    // Continuar polling en caso de error de red temporal
                });
        }, 2000); // Polling cada 2 segundos
    }
}


// Funciones globales para compatibilidad
function handleLogin(event) {
    app.handleLogin(event);
}

function goBack() {
    // Redirigir a index.html
    window.location.href = 'index.html';
}

function requestAccess() {
    app.showAlert('Redirigiendo a solicitud de acceso...');
    // Aquí se redirigiría a la pantalla de solicitud de acceso
}

// Funciones de utilidad
function addRippleEffect(element) {
    element.addEventListener('click', function(e) {
        const ripple = document.createElement('span');
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple 0.6s linear;
            pointer-events: none;
        `;
        
        this.style.position = 'relative';
        this.style.overflow = 'hidden';
        this.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    });
}

// CSS para animación de ripple
const rippleCSS = `
@keyframes ripple {
    to {
        transform: scale(4);
        opacity: 0;
    }
}
`;

const style = document.createElement('style');
style.textContent = rippleCSS;
document.head.appendChild(style);

// Inicializar aplicación cuando el DOM esté listo
let app;
document.addEventListener('DOMContentLoaded', function() {
    app = new MobileApp();
    
    // Agregar efectos ripple a los botones
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(button => {
        addRippleEffect(button);
    });
    
    // Agregar efectos ripple a los items de navegación
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        addRippleEffect(item);
    });
});

// Manejar orientación del dispositivo
window.addEventListener('orientationchange', function() {
    setTimeout(() => {
        window.scrollTo(0, 0);
    }, 100);
});

// Prevenir comportamientos por defecto en móviles
document.addEventListener('touchstart', function(e) {
    if (e.touches.length > 1) {
        e.preventDefault();
    }
}, { passive: false });

// Prevenir zoom con doble tap
let lastTouchEnd = 0;
document.addEventListener('touchend', function(e) {
    const now = (new Date()).getTime();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
}, false);
// Main Application Controller
const App = {
    currentView: 'landing',

    // Initialize application
    async init() {
        console.log('Initializing Xero Integration Agent...');
        console.log('Config check:', {
            clientId: XeroConfig.clientId,
            redirectUri: XeroConfig.redirectUri,
            isConfigured: XeroConfig.isConfigured()
        });

        // Check configuration
        if (!XeroConfig.isConfigured()) {
            this.showConfigurationError();
            return;
        }

        // Set up event listeners
        this.setupEventListeners();

        // Handle OAuth callback
        try {
            const tokens = await XeroOAuth.handleCallback();
            if (tokens) {
                console.log('OAuth tokens received successfully');
                this.showSuccess('Successfully connected to Xero!');
                this.onAuthenticated();
            } else {
                console.log('No OAuth callback detected');
            }
        } catch (error) {
            console.error('OAuth callback error:', error);
            this.showError(`Authentication failed: ${error.message}`);
        }

        // Check if already authenticated
        if (XeroOAuth.isAuthenticated()) {
            console.log('User is already authenticated');
            this.onAuthenticated();
        } else {
            console.log('User is not authenticated - showing landing page');
        }
    },

    // Set up event listeners
    setupEventListeners() {
        // Connect button
        const connectBtn = document.getElementById('connect-xero-btn');
        if (connectBtn) {
            connectBtn.addEventListener('click', () => this.connect());
        }

        // Navigation buttons
        document.getElementById('nav-dashboard')?.addEventListener('click', () => {
            this.showView('dashboard');
            Dashboard.loadDashboard();
        });

        document.getElementById('nav-invoices')?.addEventListener('click', () => {
            this.showView('invoices');
            InvoiceManager.loadInvoices();
        });

        // Logout button
        document.getElementById('logout-btn')?.addEventListener('click', () => {
            this.logout();
        });
    },

    // Start OAuth connection
    async connect() {
        try {
            await XeroOAuth.startAuthFlow();
        } catch (error) {
            console.error('Connection error:', error);
            this.showError(error.message);
        }
    },

    // Handle successful authentication
    onAuthenticated() {
        console.log('User authenticated');
        
        // Show logout button
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.style.display = 'block';
        }

        // Navigate to dashboard
        this.showView('dashboard');
        Dashboard.loadDashboard();
    },

    // Logout
    logout() {
        if (confirm('Are you sure you want to disconnect from Xero?')) {
            XeroOAuth.clearTokens();
            
            // Hide logout button
            const logoutBtn = document.getElementById('logout-btn');
            if (logoutBtn) {
                logoutBtn.style.display = 'none';
            }

            // Show landing page
            this.showView('landing');
            this.showSuccess('Disconnected from Xero');
        }
    },

    // Show view
    showView(viewName) {
        // Hide all views
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });

        // Show selected view
        const view = document.getElementById(`${viewName}-view`);
        if (view) {
            view.classList.add('active');
            this.currentView = viewName;
        }
    },

    // Show success message
    showSuccess(message) {
        const statusEl = document.getElementById('connection-status');
        if (statusEl) {
            statusEl.textContent = message;
            statusEl.className = 'status-message success';
            
            // Clear after 5 seconds
            setTimeout(() => {
                statusEl.textContent = '';
                statusEl.className = 'status-message';
            }, 5000);
        }
    },

    // Show error message
    showError(message) {
        const statusEl = document.getElementById('connection-status');
        if (statusEl) {
            statusEl.textContent = message;
            statusEl.className = 'status-message error';
        }
    },

    // Show configuration error
    showConfigurationError() {
        const statusEl = document.getElementById('connection-status');
        if (statusEl) {
            statusEl.innerHTML = `
                <strong>Configuration Required</strong><br>
                Please update <code>js/config.js</code> with your Xero Client ID.<br>
                <a href="https://developer.xero.com/app/manage" target="_blank">Create a Xero app here</a>
            `;
            statusEl.className = 'status-message error';
        }

        // Disable connect button
        const connectBtn = document.getElementById('connect-xero-btn');
        if (connectBtn) {
            connectBtn.disabled = true;
            connectBtn.textContent = 'Configuration Required';
        }
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

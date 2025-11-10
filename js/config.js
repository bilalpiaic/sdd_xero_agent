// Xero API Configuration
// NOTE: You need to create a Xero app at https://developer.xero.com/app/manage
// and update these values with your actual Client ID and Redirect URI

const XeroConfig = {
    // IMPORTANT: Replace with your actual Xero OAuth Client ID
    clientId: '49C5D3CE25C04C888BEB6460FA327723',
    
    // Client Secret (required for confidential clients)
    clientSecret: 'KX5GUyQI5052GVDkr6RRZT2PLVCPVH5aNeMR4crNBnVifS_c',
    
    // Redirect URI must match exactly what's configured in your Xero app
    // For local development: http://localhost:8000
    // For production: your actual domain
    redirectUri: window.location.origin + window.location.pathname,
    
    // Xero OAuth endpoints
    authorizationEndpoint: 'https://login.xero.com/identity/connect/authorize',
    tokenEndpoint: 'https://identity.xero.com/connect/token',
    
    // Xero API base URL
    apiBaseUrl: 'https://api.xero.com/api.xro/2.0',
    
    // OAuth scopes - what permissions we're requesting
    scopes: [
        'openid',
        'profile',
        'email',
        'accounting.transactions.read',
        'accounting.contacts.read',
        'accounting.settings.read'
    ].join(' ')
};

// Helper to check if configuration is complete
XeroConfig.isConfigured = function() {
    return this.clientId && this.clientId !== 'YOUR_XERO_CLIENT_ID_HERE';
};

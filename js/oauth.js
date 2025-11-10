// OAuth 2.0 PKCE Implementation for Xero
const XeroOAuth = {
    // Generate random string for state parameter
    generateRandomString(length = 32) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        const randomValues = new Uint8Array(length);
        crypto.getRandomValues(randomValues);
        for (let i = 0; i < length; i++) {
            result += chars[randomValues[i] % chars.length];
        }
        return result;
    },

    // Generate code verifier for PKCE
    generateCodeVerifier() {
        return this.generateRandomString(128);
    },

    // Generate code challenge from verifier
    async generateCodeChallenge(verifier) {
        const encoder = new TextEncoder();
        const data = encoder.encode(verifier);
        const digest = await crypto.subtle.digest('SHA-256', data);
        return this.base64URLEncode(digest);
    },

    // Base64 URL encode
    base64URLEncode(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary)
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '');
    },

    // Start OAuth flow
    async startAuthFlow() {
        if (!XeroConfig.isConfigured()) {
            throw new Error('Xero configuration is incomplete. Please update config.js with your Client ID.');
        }

        const state = this.generateRandomString();
        const codeVerifier = this.generateCodeVerifier();
        const codeChallenge = await this.generateCodeChallenge(codeVerifier);

        // Store state and verifier for later verification
        sessionStorage.setItem('oauth_state', state);
        sessionStorage.setItem('code_verifier', codeVerifier);

        // Build authorization URL
        const params = new URLSearchParams({
            response_type: 'code',
            client_id: XeroConfig.clientId,
            redirect_uri: XeroConfig.redirectUri,
            scope: XeroConfig.scopes,
            state: state,
            code_challenge: codeChallenge,
            code_challenge_method: 'S256'
        });

        const authUrl = `${XeroConfig.authorizationEndpoint}?${params.toString()}`;
        
        // Redirect to Xero for authorization
        window.location.href = authUrl;
    },

    // Handle OAuth callback
    async handleCallback() {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        const state = urlParams.get('state');
        const error = urlParams.get('error');

        if (error) {
            throw new Error(`OAuth error: ${error} - ${urlParams.get('error_description')}`);
        }

        if (!code || !state) {
            return null; // Not a callback URL
        }

        // Verify state
        const savedState = sessionStorage.getItem('oauth_state');
        if (state !== savedState) {
            throw new Error('Invalid state parameter - possible CSRF attack');
        }

        // Exchange code for token
        const codeVerifier = sessionStorage.getItem('code_verifier');
        const tokens = await this.exchangeCodeForToken(code, codeVerifier);

        // Clean up session storage
        sessionStorage.removeItem('oauth_state');
        sessionStorage.removeItem('code_verifier');

        // Store tokens
        this.storeTokens(tokens);

        // Clean URL (remove query parameters)
        window.history.replaceState({}, document.title, window.location.pathname);

        return tokens;
    },

    // Exchange authorization code for access token
    async exchangeCodeForToken(code, codeVerifier) {
        const params = new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: XeroConfig.clientId,
            code: code,
            redirect_uri: XeroConfig.redirectUri,
            code_verifier: codeVerifier
        });

        // Add client secret if available (for confidential clients)
        if (XeroConfig.clientSecret) {
            params.append('client_secret', XeroConfig.clientSecret);
        }

        const response = await fetch(XeroConfig.tokenEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString()
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Token exchange failed: ${error}`);
        }

        return await response.json();
    },

    // Store tokens securely
    storeTokens(tokens) {
        const expiresAt = Date.now() + (tokens.expires_in * 1000);
        sessionStorage.setItem('access_token', tokens.access_token);
        sessionStorage.setItem('refresh_token', tokens.refresh_token);
        sessionStorage.setItem('token_expires_at', expiresAt.toString());
        sessionStorage.setItem('id_token', tokens.id_token);
    },

    // Get current access token (refresh if needed)
    async getAccessToken() {
        const token = sessionStorage.getItem('access_token');
        const expiresAt = parseInt(sessionStorage.getItem('token_expires_at'));

        if (!token) {
            return null;
        }

        // Check if token is expired or will expire in next 5 minutes
        if (Date.now() >= expiresAt - 300000) {
            return await this.refreshAccessToken();
        }

        return token;
    },

    // Refresh access token
    async refreshAccessToken() {
        const refreshToken = sessionStorage.getItem('refresh_token');
        
        if (!refreshToken) {
            throw new Error('No refresh token available');
        }

        const params = new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: XeroConfig.clientId,
            refresh_token: refreshToken
        });

        // Add client secret if available (for confidential clients)
        if (XeroConfig.clientSecret) {
            params.append('client_secret', XeroConfig.clientSecret);
        }

        const response = await fetch(XeroConfig.tokenEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString()
        });

        if (!response.ok) {
            // Refresh failed - clear tokens and require re-auth
            this.clearTokens();
            throw new Error('Token refresh failed - please reconnect');
        }

        const tokens = await response.json();
        this.storeTokens(tokens);
        return tokens.access_token;
    },

    // Check if user is authenticated
    isAuthenticated() {
        return sessionStorage.getItem('access_token') !== null;
    },

    // Clear all tokens (logout)
    clearTokens() {
        sessionStorage.removeItem('access_token');
        sessionStorage.removeItem('refresh_token');
        sessionStorage.removeItem('token_expires_at');
        sessionStorage.removeItem('id_token');
        sessionStorage.removeItem('tenant_id');
        sessionStorage.removeItem('org_name');
    }
};

// Xero API Client
const XeroAPI = {
    // Get tenant ID (organization)
    async getTenantId() {
        let tenantId = sessionStorage.getItem('tenant_id');
        
        if (!tenantId) {
            const connections = await this.makeRequest('https://api.xero.com/connections');
            if (connections && connections.length > 0) {
                tenantId = connections[0].tenantId;
                sessionStorage.setItem('tenant_id', tenantId);
                sessionStorage.setItem('org_name', connections[0].tenantName);
            }
        }
        
        return tenantId;
    },

    // Make authenticated API request
    async makeRequest(url, options = {}) {
        const token = await XeroOAuth.getAccessToken();
        
        if (!token) {
            throw new Error('Not authenticated');
        }

        const tenantId = await this.getTenantId();
        
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            ...options.headers
        };

        // Add tenant ID header for Xero API calls
        if (url.includes('api.xero.com/api.xro')) {
            headers['xero-tenant-id'] = tenantId;
        }

        const response = await fetch(url, {
            ...options,
            headers
        });

        if (response.status === 401) {
            // Token expired, try refresh
            try {
                await XeroOAuth.refreshAccessToken();
                // Retry request with new token
                return this.makeRequest(url, options);
            } catch (error) {
                XeroOAuth.clearTokens();
                throw new Error('Authentication expired - please reconnect');
            }
        }

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API request failed: ${response.status} - ${errorText}`);
        }

        return await response.json();
    },

    // Get invoices
    async getInvoices(page = 1) {
        const url = `${XeroConfig.apiBaseUrl}/Invoices?page=${page}`;
        return await this.makeRequest(url);
    },

    // Get single invoice
    async getInvoice(invoiceId) {
        const url = `${XeroConfig.apiBaseUrl}/Invoices/${invoiceId}`;
        return await this.makeRequest(url);
    },

    // Get contacts
    async getContacts() {
        const url = `${XeroConfig.apiBaseUrl}/Contacts`;
        return await this.makeRequest(url);
    },

    // Get accounts
    async getAccounts() {
        const url = `${XeroConfig.apiBaseUrl}/Accounts`;
        return await this.makeRequest(url);
    },

    // Get organization info
    async getOrganisation() {
        const url = `${XeroConfig.apiBaseUrl}/Organisation`;
        return await this.makeRequest(url);
    },

    // Get bank transactions
    async getBankTransactions() {
        const url = `${XeroConfig.apiBaseUrl}/BankTransactions`;
        return await this.makeRequest(url);
    }
};

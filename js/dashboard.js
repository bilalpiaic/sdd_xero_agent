// Dashboard Controller
const Dashboard = {
    // Load dashboard data
    async loadDashboard() {
        try {
            // Get organization name
            const orgName = sessionStorage.getItem('org_name') || 'Unknown';
            document.getElementById('org-name').textContent = orgName;

            // Get invoice count
            const invoiceData = await XeroAPI.getInvoices();
            const invoiceCount = invoiceData.Invoices?.length || 0;
            document.getElementById('invoice-count').textContent = invoiceCount;

            // Calculate accounts receivable (sum of unpaid invoices)
            const invoices = invoiceData.Invoices || [];
            const receivable = invoices
                .filter(inv => inv.Status === 'AUTHORISED' || inv.Status === 'SUBMITTED')
                .reduce((sum, inv) => sum + (inv.AmountDue || 0), 0);
            
            document.getElementById('accounts-receivable').textContent = 
                `$${receivable.toFixed(2)}`;

        } catch (error) {
            console.error('Failed to load dashboard:', error);
            document.getElementById('dashboard-content').innerHTML = 
                `<p class="status-message error">Failed to load dashboard: ${error.message}</p>`;
        }
    }
};

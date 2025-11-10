// Invoice Management
const InvoiceManager = {
    currentInvoices: [],

    // Load and display invoices
    async loadInvoices() {
        const listElement = document.getElementById('invoice-list');
        const loadingElement = document.getElementById('loading-indicator');
        
        try {
            loadingElement.style.display = 'block';
            listElement.innerHTML = '';

            const data = await XeroAPI.getInvoices();
            this.currentInvoices = data.Invoices || [];

            if (this.currentInvoices.length === 0) {
                listElement.innerHTML = '<p class="status-message info">No invoices found</p>';
                return;
            }

            this.renderInvoiceList();
        } catch (error) {
            console.error('Failed to load invoices:', error);
            listElement.innerHTML = `<p class="status-message error">Failed to load invoices: ${error.message}</p>`;
        } finally {
            loadingElement.style.display = 'none';
        }
    },

    // Render invoice list
    renderInvoiceList() {
        const listElement = document.getElementById('invoice-list');
        
        const html = this.currentInvoices.map(invoice => {
            const date = new Date(invoice.Date).toLocaleDateString();
            const dueDate = invoice.DueDate ? new Date(invoice.DueDate).toLocaleDateString() : 'N/A';
            const status = (invoice.Status || 'UNKNOWN').toLowerCase();
            
            return `
                <div class="invoice-item" data-invoice-id="${invoice.InvoiceID}">
                    <div class="invoice-header">
                        <span class="invoice-number">${invoice.InvoiceNumber || 'N/A'}</span>
                        <span class="invoice-status ${status}">${invoice.Status}</span>
                    </div>
                    <div class="invoice-details">
                        <strong>${invoice.Contact?.Name || 'Unknown Contact'}</strong><br>
                        Date: ${date} | Due: ${dueDate}
                    </div>
                    <div class="invoice-amount">
                        ${invoice.CurrencyCode || 'NZD'} ${this.formatCurrency(invoice.Total || 0)}
                    </div>
                </div>
            `;
        }).join('');

        listElement.innerHTML = html;

        // Add click handlers
        listElement.querySelectorAll('.invoice-item').forEach(item => {
            item.addEventListener('click', () => {
                const invoiceId = item.dataset.invoiceId;
                this.showInvoiceDetail(invoiceId);
            });
        });
    },

    // Show invoice detail
    async showInvoiceDetail(invoiceId) {
        const invoice = this.currentInvoices.find(inv => inv.InvoiceID === invoiceId);
        
        if (!invoice) {
            console.error('Invoice not found');
            return;
        }

        document.getElementById('invoice-list').style.display = 'none';
        const detailElement = document.getElementById('invoice-detail');
        detailElement.style.display = 'block';

        const contentElement = document.getElementById('invoice-detail-content');
        
        const date = new Date(invoice.Date).toLocaleDateString();
        const dueDate = invoice.DueDate ? new Date(invoice.DueDate).toLocaleDateString() : 'N/A';

        let html = `
            <div class="detail-section">
                <h3>Invoice ${invoice.InvoiceNumber}</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <div class="detail-label">Contact</div>
                        <div class="detail-value">${invoice.Contact?.Name || 'Unknown'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Status</div>
                        <div class="detail-value">${invoice.Status}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Date</div>
                        <div class="detail-value">${date}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Due Date</div>
                        <div class="detail-value">${dueDate}</div>
                    </div>
                </div>
            </div>
        `;

        // Line items
        if (invoice.LineItems && invoice.LineItems.length > 0) {
            html += `
                <div class="detail-section">
                    <h3>Line Items</h3>
                    <table class="line-items-table">
                        <thead>
                            <tr>
                                <th>Description</th>
                                <th class="text-right">Quantity</th>
                                <th class="text-right">Unit Amount</th>
                                <th class="text-right">Tax</th>
                                <th class="text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${invoice.LineItems.map(item => `
                                <tr>
                                    <td>${item.Description || 'N/A'}</td>
                                    <td class="text-right">${item.Quantity || 0}</td>
                                    <td class="text-right">${this.formatCurrency(item.UnitAmount || 0)}</td>
                                    <td class="text-right">${this.formatCurrency(item.TaxAmount || 0)}</td>
                                    <td class="text-right">${this.formatCurrency(item.LineAmount || 0)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        // Totals
        html += `
            <div class="detail-section">
                <h3>Totals</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <div class="detail-label">Subtotal</div>
                        <div class="detail-value">${invoice.CurrencyCode || 'NZD'} ${this.formatCurrency(invoice.SubTotal || 0)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Total Tax</div>
                        <div class="detail-value">${invoice.CurrencyCode || 'NZD'} ${this.formatCurrency(invoice.TotalTax || 0)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Total</div>
                        <div class="detail-value">${invoice.CurrencyCode || 'NZD'} ${this.formatCurrency(invoice.Total || 0)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Amount Due</div>
                        <div class="detail-value">${invoice.CurrencyCode || 'NZD'} ${this.formatCurrency(invoice.AmountDue || 0)}</div>
                    </div>
                </div>
            </div>
        `;

        contentElement.innerHTML = html;
    },

    // Go back to list
    backToList() {
        document.getElementById('invoice-detail').style.display = 'none';
        document.getElementById('invoice-list').style.display = 'block';
    },

    // Format currency
    formatCurrency(amount) {
        return parseFloat(amount).toFixed(2);
    }
};

// Initialize back button
document.addEventListener('DOMContentLoaded', () => {
    const backBtn = document.getElementById('back-to-list');
    if (backBtn) {
        backBtn.addEventListener('click', () => InvoiceManager.backToList());
    }
});

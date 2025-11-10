# Xero MCP Server

Model Context Protocol (MCP) server for Xero Accounting API integration. Allows AI assistants to interact with Xero accounting data.

## Features

- 🔐 OAuth 2.0 authentication with Xero
- 📊 Invoice management (list, get, create)
- 👥 Contact management
- 💰 Bank transaction access
- 📈 Chart of accounts access
- 🏢 Organization information
- 🤖 Full MCP protocol support

## Installation

```bash
cd xero-mcp-server
npm install
```

## Configuration

1. Create a Xero app at https://developer.xero.com/app/manage
2. Copy `.env.example` to `.env`
3. Update `.env` with your credentials:

```env
XERO_CLIENT_ID=your_client_id_here
XERO_CLIENT_SECRET=your_client_secret_here
XERO_REDIRECT_URI=http://localhost:5000/callback
XERO_SCOPES=openid,profile,email,accounting.transactions,accounting.contacts,accounting.settings
```

## Usage

### As a Standalone MCP Server

```bash
npm start
```

### In Claude Desktop

Add to your Claude Desktop configuration (`~/Library/Application Support/Claude/claude_desktop_config.json` on Mac):

```json
{
  "mcpServers": {
    "xero": {
      "command": "node",
      "args": ["/path/to/xero-mcp-server/src/index.js"],
      "env": {
        "XERO_CLIENT_ID": "your_client_id",
        "XERO_CLIENT_SECRET": "your_client_secret"
      }
    }
  }
}
```

### Authentication Flow

1. Call `xero_authenticate` tool to get OAuth URL
2. Visit the URL in a browser
3. Authorize the application
4. The server will automatically save tokens

## Available Tools

### `xero_get_invoices`
Get invoices from Xero with optional status filter.

```json
{
  "status": "AUTHORISED",
  "limit": 50
}
```

### `xero_get_invoice`
Get a specific invoice by ID.

```json
{
  "invoiceId": "invoice-guid-here"
}
```

### `xero_get_contacts`
Get contacts (customers/suppliers).

```json
{
  "limit": 100
}
```

### `xero_get_accounts`
Get chart of accounts.

### `xero_get_organisation`
Get organization information.

### `xero_get_bank_transactions`
Get bank transactions.

```json
{
  "limit": 50
}
```

### `xero_create_invoice`
Create a new invoice.

```json
{
  "contactId": "contact-guid-here",
  "lineItems": [
    {
      "description": "Consulting services",
      "quantity": 1,
      "unitAmount": 100.00,
      "accountCode": "200"
    }
  ],
  "date": "2025-11-10",
  "dueDate": "2025-12-10"
}
```

### `xero_authenticate`
Generate OAuth URL for authentication.

## Example Usage with AI

```
User: "Show me all unpaid invoices from Xero"

Assistant uses: xero_get_invoices with status="AUTHORISED"

User: "Create an invoice for $500 for ABC Company"

Assistant uses: 
1. xero_get_contacts to find ABC Company
2. xero_create_invoice to create the invoice
```

## Token Management

Tokens are automatically:
- Stored in `.xero-tokens.json`
- Refreshed when expired
- Reused across sessions

## Development

```bash
# Watch mode for development
npm run dev
```

## Security Notes

- Never commit `.env` or `.xero-tokens.json`
- Store credentials securely
- Use environment variables in production
- Tokens have limited lifetime and scope

## Troubleshooting

### "Not authenticated" error
Run `xero_authenticate` tool and complete OAuth flow.

### "No Xero organizations found"
Ensure your Xero account has at least one organization.

### Token expired
Tokens are automatically refreshed. If issues persist, delete `.xero-tokens.json` and re-authenticate.

## License

MIT

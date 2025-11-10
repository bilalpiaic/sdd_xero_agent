# Xero MCP Server Integration Guide

This project now includes a **Model Context Protocol (MCP)** server that allows AI assistants to interact directly with Xero Accounting API.

## What is MCP?

MCP (Model Context Protocol) is a standard protocol that allows AI assistants like Claude to interact with external services. The Xero MCP server enables:

- 🤖 AI assistants to query Xero data
- 📊 Automated invoice management
- 💬 Natural language interaction with accounting data
- 🔄 Real-time data access without manual OAuth flows

## Architecture

```
┌─────────────────┐
│  AI Assistant   │
│   (Claude)      │
└────────┬────────┘
         │ MCP Protocol
         ↓
┌─────────────────┐
│  Xero MCP       │
│    Server       │
└────────┬────────┘
         │ Xero API
         ↓
┌─────────────────┐
│  Xero Accounts  │
└─────────────────┘
```

## Quick Start

### 1. Install Dependencies

```bash
cd xero-mcp-server
npm install
```

### 2. Configure Credentials

The `.env` file is already configured with your credentials:

```env
XERO_CLIENT_ID=EE3FBB75078443C8B175FFF2437B156E
XERO_CLIENT_SECRET=CfbteXeTpkhWQtL48Pd9Km_68k_rjoGCuSiJbb25B2uWS91E
XERO_REDIRECT_URI=http://localhost:5000/callback
```

### 3. Update Xero App Settings

1. Go to https://developer.xero.com/app/manage
2. Edit your app
3. Add redirect URI: `http://localhost:5000/callback`
4. Save changes

### 4. Authenticate

```bash
npm run auth
```

This will:
- Start a local server on port 5000
- Open your browser for Xero authentication
- Save tokens automatically

### 5. Start the MCP Server

```bash
npm start
```

## Using with Claude Desktop

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "xero": {
      "command": "node",
      "args": [
        "/home/mbilal71/projects/sdd/sdd_xero_agent/xero-mcp-server/src/index.js"
      ]
    }
  }
}
```

Then restart Claude Desktop.

## Available MCP Tools

### Invoice Operations
- `xero_get_invoices` - List invoices with filters
- `xero_get_invoice` - Get specific invoice
- `xero_create_invoice` - Create new invoice

### Data Access
- `xero_get_contacts` - List customers/suppliers
- `xero_get_accounts` - Chart of accounts
- `xero_get_organisation` - Organization info
- `xero_get_bank_transactions` - Bank transactions

### Authentication
- `xero_authenticate` - Get OAuth URL

## Example Conversations

### With AI Assistant:

**You:** "Show me all unpaid invoices"

**AI:** *Uses xero_get_invoices with status filter*
```
Found 5 unpaid invoices:
1. INV-001: ABC Company - $1,500.00
2. INV-003: XYZ Corp - $2,300.00
...
```

**You:** "Create an invoice for $500 for ABC Company"

**AI:** *Uses xero_get_contacts then xero_create_invoice*
```
Created invoice INV-042 for ABC Company:
Amount: $500.00
Status: DRAFT
Due Date: 2025-12-10
```

## Browser App vs MCP Server

### Browser Application (index.html)
- ✅ Visual interface
- ✅ Direct user interaction
- ✅ No technical setup needed
- ❌ Manual OAuth each session
- ❌ No AI integration

### MCP Server (xero-mcp-server/)
- ✅ AI assistant integration
- ✅ Automated workflows
- ✅ Persistent authentication
- ✅ Programmable access
- ❌ Requires Node.js
- ❌ CLI/technical setup

## Use Both Together!

1. **Browser app** for manual data viewing and exploration
2. **MCP server** for AI-powered automation and queries

## Troubleshooting

### "Module not found" error
```bash
cd xero-mcp-server
npm install
```

### "Not authenticated" error
```bash
npm run auth
```

### MCP server not showing in Claude
1. Check config file path
2. Restart Claude Desktop
3. Check Claude logs

### Token expired
```bash
rm .xero-tokens.json
npm run auth
```

## Security

- ✅ Tokens stored locally in `.xero-tokens.json`
- ✅ Automatic token refresh
- ✅ `.env` file not committed (in `.gitignore`)
- ⚠️ Keep `.xero-tokens.json` secure
- ⚠️ Don't share your `.env` file

## Next Steps

1. ✅ Install dependencies
2. ✅ Authenticate with Xero
3. ✅ Test MCP server
4. ✅ Configure Claude Desktop
5. ✅ Start querying Xero with AI!

## Support

- Xero API Docs: https://developer.xero.com/documentation/
- MCP Protocol: https://modelcontextprotocol.io/
- Issues: Open an issue in this repository

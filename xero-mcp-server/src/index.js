#!/usr/bin/env node

/**
 * Xero MCP Server
 * Provides AI assistants access to Xero accounting data through MCP protocol
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { XeroClient } from 'xero-node';
import { TokenSet } from 'xero-node';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

// Xero client setup
const xero = new XeroClient({
  clientId: process.env.XERO_CLIENT_ID,
  clientSecret: process.env.XERO_CLIENT_SECRET,
  redirectUris: [process.env.XERO_REDIRECT_URI || 'http://localhost:5000/callback'],
  scopes: process.env.XERO_SCOPES?.split(',') || [
    'openid',
    'profile',
    'email',
    'accounting.transactions',
    'accounting.contacts',
    'accounting.settings',
  ],
});

// Token storage
const TOKEN_PATH = path.join(process.cwd(), '.xero-tokens.json');

// Load tokens from file
function loadTokens() {
  try {
    if (fs.existsSync(TOKEN_PATH)) {
      const data = fs.readFileSync(TOKEN_PATH, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading tokens:', error);
  }
  return null;
}

// Save tokens to file
function saveTokens(tokenSet) {
  try {
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokenSet, null, 2));
  } catch (error) {
    console.error('Error saving tokens:', error);
  }
}

// Initialize Xero client with saved tokens
async function initializeXero() {
  const tokenSet = loadTokens();
  if (tokenSet) {
    await xero.setTokenSet(tokenSet);
    
    // Refresh if expired
    if (xero.tokenSet.expired()) {
      const validTokenSet = await xero.refreshToken();
      saveTokens(validTokenSet);
    }
  }
}

// Get active tenant ID
async function getActiveTenantId() {
  const tokenSet = await xero.readTokenSet();
  if (!tokenSet || !tokenSet.access_token) {
    throw new Error('Not authenticated. Please run authentication flow first.');
  }
  
  const tenants = await xero.updateTenants();
  if (!tenants || tenants.length === 0) {
    throw new Error('No Xero organizations found');
  }
  
  return tenants[0].tenantId;
}

// Create MCP server
const server = new Server(
  {
    name: 'xero-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'xero_get_invoices',
        description: 'Get invoices from Xero accounting system. Returns list of invoices with details.',
        inputSchema: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              description: 'Filter by invoice status (DRAFT, SUBMITTED, AUTHORISED, PAID)',
              enum: ['DRAFT', 'SUBMITTED', 'AUTHORISED', 'PAID', 'VOIDED'],
            },
            limit: {
              type: 'number',
              description: 'Maximum number of invoices to return (default: 100)',
              default: 100,
            },
          },
        },
      },
      {
        name: 'xero_get_invoice',
        description: 'Get a specific invoice by ID',
        inputSchema: {
          type: 'object',
          properties: {
            invoiceId: {
              type: 'string',
              description: 'Xero invoice ID (GUID)',
            },
          },
          required: ['invoiceId'],
        },
      },
      {
        name: 'xero_get_contacts',
        description: 'Get contacts (customers/suppliers) from Xero',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Maximum number of contacts to return (default: 100)',
              default: 100,
            },
          },
        },
      },
      {
        name: 'xero_get_accounts',
        description: 'Get chart of accounts from Xero',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'xero_get_organisation',
        description: 'Get organization information from Xero',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'xero_get_bank_transactions',
        description: 'Get bank transactions from Xero',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Maximum number of transactions to return (default: 100)',
              default: 100,
            },
          },
        },
      },
      {
        name: 'xero_create_invoice',
        description: 'Create a new invoice in Xero',
        inputSchema: {
          type: 'object',
          properties: {
            contactId: {
              type: 'string',
              description: 'Xero contact ID (GUID)',
            },
            lineItems: {
              type: 'array',
              description: 'Invoice line items',
              items: {
                type: 'object',
                properties: {
                  description: { type: 'string' },
                  quantity: { type: 'number' },
                  unitAmount: { type: 'number' },
                  accountCode: { type: 'string' },
                },
              },
            },
            date: {
              type: 'string',
              description: 'Invoice date (YYYY-MM-DD)',
            },
            dueDate: {
              type: 'string',
              description: 'Due date (YYYY-MM-DD)',
            },
          },
          required: ['contactId', 'lineItems'],
        },
      },
      {
        name: 'xero_authenticate',
        description: 'Generate OAuth URL for Xero authentication. User must visit this URL to authorize.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // Special case: authentication
    if (name === 'xero_authenticate') {
      const consentUrl = await xero.buildConsentUrl();
      return {
        content: [
          {
            type: 'text',
            text: `Please visit this URL to authenticate with Xero:\n\n${consentUrl}\n\nAfter authentication, you'll receive a code. Use the xero_set_token tool with that code.`,
          },
        ],
      };
    }

    // Initialize Xero for other operations
    await initializeXero();
    const tenantId = await getActiveTenantId();

    switch (name) {
      case 'xero_get_invoices': {
        const { status, limit = 100 } = args;
        let where = status ? `Status=="${status}"` : undefined;
        
        const response = await xero.accountingApi.getInvoices(tenantId, undefined, where, undefined, undefined, undefined, undefined, limit);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(response.body.invoices, null, 2),
            },
          ],
        };
      }

      case 'xero_get_invoice': {
        const { invoiceId } = args;
        const response = await xero.accountingApi.getInvoice(tenantId, invoiceId);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(response.body.invoices[0], null, 2),
            },
          ],
        };
      }

      case 'xero_get_contacts': {
        const { limit = 100 } = args;
        const response = await xero.accountingApi.getContacts(tenantId, undefined, undefined, undefined, undefined, limit);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(response.body.contacts, null, 2),
            },
          ],
        };
      }

      case 'xero_get_accounts': {
        const response = await xero.accountingApi.getAccounts(tenantId);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(response.body.accounts, null, 2),
            },
          ],
        };
      }

      case 'xero_get_organisation': {
        const response = await xero.accountingApi.getOrganisations(tenantId);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(response.body.organisations[0], null, 2),
            },
          ],
        };
      }

      case 'xero_get_bank_transactions': {
        const { limit = 100 } = args;
        const response = await xero.accountingApi.getBankTransactions(tenantId, undefined, undefined, undefined, undefined, limit);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(response.body.bankTransactions, null, 2),
            },
          ],
        };
      }

      case 'xero_create_invoice': {
        const { contactId, lineItems, date, dueDate } = args;
        
        const invoice = {
          type: 'ACCREC',
          contact: { contactID: contactId },
          lineItems: lineItems.map(item => ({
            description: item.description,
            quantity: item.quantity,
            unitAmount: item.unitAmount,
            accountCode: item.accountCode,
          })),
          date: date || new Date().toISOString().split('T')[0],
          dueDate: dueDate,
          status: 'DRAFT',
        };

        const response = await xero.accountingApi.createInvoices(tenantId, { invoices: [invoice] });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(response.body.invoices[0], null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  console.error('Starting Xero MCP Server...');
  
  // Check for required environment variables
  if (!process.env.XERO_CLIENT_ID || !process.env.XERO_CLIENT_SECRET) {
    console.error('ERROR: XERO_CLIENT_ID and XERO_CLIENT_SECRET must be set in .env file');
    process.exit(1);
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  console.error('Xero MCP Server running on stdio');
  console.error('Client ID:', process.env.XERO_CLIENT_ID?.substring(0, 8) + '...');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

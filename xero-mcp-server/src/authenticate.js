#!/usr/bin/env node

/**
 * Xero OAuth Authentication Helper
 * Run this to authenticate with Xero and save tokens
 */

import { XeroClient } from 'xero-node';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import http from 'http';
import url from 'url';

dotenv.config();

const TOKEN_PATH = path.join(process.cwd(), '.xero-tokens.json');

const xero = new XeroClient({
  clientId: process.env.XERO_CLIENT_ID,
  clientSecret: process.env.XERO_CLIENT_SECRET,
  redirectUris: [process.env.XERO_REDIRECT_URI || 'http://localhost:8502/callback'],
  scopes: process.env.XERO_SCOPES?.split(',') || [
    'openid',
    'profile',
    'email',
    'accounting.transactions',
    'accounting.contacts',
    'accounting.settings',
  ],
});

// Create a simple HTTP server to handle OAuth callback
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  
  if (parsedUrl.pathname === '/callback') {
    const { code } = parsedUrl.query;
    
    if (code) {
      try {
        // Exchange code for tokens
        const tokenSet = await xero.apiCallback(req.url);
        
        // Save tokens
        fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokenSet, null, 2));
        
        // Get organization info
        await xero.updateTenants();
        const tenants = xero.tenants;
        
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <html>
            <head><title>Authentication Successful</title></head>
            <body style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
              <h1 style="color: green;">✓ Successfully authenticated with Xero!</h1>
              <p>Connected to organization: <strong>${tenants[0]?.tenantName || 'Unknown'}</strong></p>
              <p>Tokens have been saved to .xero-tokens.json</p>
              <p>You can now close this window and use the MCP server.</p>
              <script>setTimeout(() => window.close(), 3000);</script>
            </body>
          </html>
        `);
        
        console.log('\n✓ Authentication successful!');
        console.log('Organization:', tenants[0]?.tenantName);
        console.log('Tokens saved to:', TOKEN_PATH);
        console.log('\nYou can now start the MCP server with: npm start');
        
        setTimeout(() => {
          server.close();
          process.exit(0);
        }, 1000);
        
      } catch (error) {
        console.error('Error during OAuth callback:', error);
        res.writeHead(500, { 'Content-Type': 'text/html' });
        res.end(`
          <html>
            <body style="font-family: Arial; text-align: center; padding: 50px;">
              <h1 style="color: red;">✗ Authentication Failed</h1>
              <p>${error.message}</p>
            </body>
          </html>
        `);
      }
    }
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

async function authenticate() {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   Xero MCP Server Authentication      ║');
  console.log('╚════════════════════════════════════════╝\n');

  // Check credentials
  if (!process.env.XERO_CLIENT_ID || !process.env.XERO_CLIENT_SECRET) {
    console.error('ERROR: Missing credentials in .env file');
    console.error('Please set XERO_CLIENT_ID and XERO_CLIENT_SECRET');
    process.exit(1);
  }

  // Start callback server
  const PORT = 8502;
  server.listen(PORT, () => {
    console.log(`Callback server listening on port ${PORT}\n`);
  });

  // Generate consent URL
  const consentUrl = await xero.buildConsentUrl();
  
  console.log('📋 Step 1: Open this URL in your browser:\n');
  console.log(consentUrl);
  console.log('\n📋 Step 2: Log in to Xero and authorize the application');
  console.log('\n⏳ Waiting for authorization...\n');
}

authenticate().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

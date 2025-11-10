# Xero Integration Agent

A browser-based application for viewing Xero accounting data including invoices, contacts, and dashboard metrics. Built with pure HTML/CSS/JavaScript using OAuth 2.0 PKCE for secure authentication.

## Features

✅ **Secure OAuth 2.0 Authentication** - Connect to Xero using PKCE flow  
✅ **Invoice Management** - View, search, and filter invoices  
✅ **Invoice Details** - See complete invoice information including line items  
✅ **Dashboard** - Overview of key accounting metrics  
✅ **No Backend Required** - Runs entirely in the browser  
✅ **Responsive Design** - Works on desktop and mobile devices  

## Quick Start

### 1. Create a Xero Application

1. Go to [Xero Developer Portal](https://developer.xero.com/app/manage)
2. Click "New app"
3. Fill in the details:
   - **App name**: Xero Integration Agent
   - **Integration type**: Web app
   - **Company or application URL**: Your domain (or http://localhost:8000 for testing)
   - **Redirect URI**: http://localhost:8000 (or your actual domain)
4. Click "Create app"
5. Copy your **Client ID** from the app configuration page

### 2. Configure the Application

1. Open `js/config.js`
2. Replace `YOUR_XERO_CLIENT_ID_HERE` with your actual Client ID:

```javascript
clientId: 'YOUR_ACTUAL_CLIENT_ID',
```

3. Update `redirectUri` if not using localhost:8000:

```javascript
redirectUri: 'https://yourdomain.com',
```

### 3. Run the Application

**Option A: Using Python (recommended for local testing)**

```bash
# Python 3
python3 -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

**Option B: Using Node.js**

```bash
npx http-server -p 8000
```

**Option C: Using PHP**

```bash
php -S localhost:8000
```

Then open http://localhost:8000 in your browser.

### 4. Connect to Xero

1. Click "Connect to Xero"
2. Log in with your Xero credentials
3. Authorize the application
4. You'll be redirected back and authenticated

## Usage

### Dashboard
View key metrics including:
- Connected organization name
- Total invoice count
- Accounts receivable summary

### Invoices
- Browse all invoices from your Xero account
- Click any invoice to view detailed information
- See line items, tax breakdown, and payment status

### Disconnect
Click the "Disconnect" button in the header to revoke access and clear stored tokens.

## Project Structure

```
/
├── index.html              # Main application shell
├── css/
│   └── styles.css         # Application styling
├── js/
│   ├── config.js          # Xero API configuration
│   ├── oauth.js           # OAuth 2.0 PKCE implementation
│   ├── xero-api.js        # Xero API client wrapper
│   ├── app.js             # Main application controller
│   ├── invoices.js        # Invoice list and detail views
│   └── dashboard.js       # Dashboard controller
├── specs/                 # Feature specifications (SDD)
└── README.md
```

## Security Features

- **OAuth 2.0 PKCE**: Secure authorization without client secrets
- **Token Refresh**: Automatic token renewal before expiration
- **Session Storage**: Tokens stored in browser session (cleared on tab close)
- **State Verification**: CSRF protection with state parameter validation
- **HTTPS Required**: Production deployment must use HTTPS

## API Scopes

The application requests the following Xero API scopes:
- `openid` - Basic authentication
- `profile` - User profile information
- `email` - User email address
- `accounting.transactions.read` - Read invoices and transactions
- `accounting.contacts.read` - Read contact information
- `accounting.settings.read` - Read organization settings

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

Modern browsers with ES6+ and Crypto API support required.

## Troubleshooting

### "Configuration Required" Error
- Make sure you've updated `js/config.js` with your Xero Client ID
- Verify the redirect URI in config.js matches your Xero app settings

### "Invalid Redirect URI" Error
- Ensure the redirect URI in your Xero app exactly matches the URL you're accessing
- Include protocol (http/https), domain, and port if applicable
- No trailing slashes

### "Authentication Expired"
- Click "Disconnect" and reconnect to Xero
- Tokens are session-based and cleared when you close the browser tab

### Invoices Not Loading
- Check browser console for API errors
- Verify your Xero account has invoices
- Ensure you've granted the necessary permissions during OAuth flow

## Development

Built following Spec-Driven Development (SDD) methodology:
- Specifications: `specs/001-name-xero-integration/spec.md`
- Implementation Plan: `specs/001-name-xero-integration/plan.md`
- Feature Branch: `001-name-xero-integration`

### Testing
- Test OAuth flow with Xero demo company
- Verify invoice list rendering
- Test invoice detail view
- Check token refresh mechanism
- Validate error handling

## Deployment

For production deployment:

1. Update `js/config.js` with production Client ID and redirect URI
2. Deploy static files to any web server or CDN
3. Ensure HTTPS is enabled
4. Update Xero app redirect URI to production URL

### Deployment Options
- **GitHub Pages**: Free static hosting
- **Netlify**: Free tier with automatic HTTPS
- **Vercel**: Free static hosting
- **Amazon S3 + CloudFront**: Scalable CDN hosting
- **Any web server**: Apache, Nginx, etc.

## License

MIT

## Resources

- [Xero API Documentation](https://developer.xero.com/documentation/)
- [OAuth 2.0 PKCE Spec](https://oauth.net/2/pkce/)
- [Xero Developer Portal](https://developer.xero.com/)

## Support

For issues related to:
- **Xero API**: Contact Xero Developer Support
- **This Application**: Open an issue in the repository

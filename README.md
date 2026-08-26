# personal_website

## Contact system

The portfolio keeps its existing visual design and adds WhatsApp CTAs, a lightweight rule-based Project Assistant, and a server-side project inquiry endpoint.

### Local setup

1. Copy `.env.example` to `.env`.
2. Fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and the verified `SMTP_FROM` address.
3. Run `npm run server` to serve the site and `/api/contact` together.
4. Open `http://localhost:3000` and test the contact flows.

`CONTACT_RECIPIENT` defaults to `alihusnin498@gmail.com`. The server sets the visitor email as `Reply-To` while keeping the configured sender as the actual sender. Never commit `.env`.

Static hosts such as GitHub Pages cannot run `server.mjs`; use the Netlify Function below for production email. WhatsApp links work independently.

### Netlify deployment

Netlify uses `netlify/functions/contact.mjs` for production email. `netlify.toml` proxies `/api/contact` to that Function, so the frontend keeps the same API path. `server.mjs` remains for local development only and is not used by Netlify.

Netlify settings should use the repository root as the base directory, `npm run build` as the build command, `dist` as the publish directory, and `netlify/functions` as the Functions directory. Add the SMTP variables from `.env.example` in Site configuration > Environment variables. Do not add SMTP secrets to the repository.

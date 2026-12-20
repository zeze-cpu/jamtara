// Hostinger runs `npm start` without applying cross-env from devDependencies.
// Set production mode before server/index.mjs loads dotenv and validates config.
process.env.NODE_ENV = 'production';
await import('./index.mjs');

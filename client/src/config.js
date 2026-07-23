/**
 * ListingPress — client configuration
 *
 * The app talks to the ListingPress API for real auth, generation, listings
 * and usage. Override the endpoint for local development with VITE_API_BASE
 * (e.g. VITE_API_BASE=http://localhost:3001); it defaults to the deployed
 * backend so a production build works with no extra configuration.
 */
export const API_BASE =
  import.meta.env.VITE_API_BASE || 'https://etsy-ai-listing-generator-backend.vercel.app'

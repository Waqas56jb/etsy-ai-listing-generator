/**
 * ListingPress Admin — configuration
 *
 * The console talks to the ListingPress API. Override the endpoint for local
 * development with VITE_API_BASE (e.g. http://localhost:3001); it defaults to
 * the deployed backend so a production build works with no extra config.
 */
export const API_BASE =
  import.meta.env.VITE_API_BASE || 'https://etsy-ai-listing-generator-backend.vercel.app'

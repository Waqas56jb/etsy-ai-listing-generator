/**
 * ListingPress Admin — configuration
 *
 * The console talks to the ListingPress API. Point VITE_API_BASE at your
 * server.js deployment; it defaults to the local dev server.
 */
export const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:3001'

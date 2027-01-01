/* Booking integration.
   Aurelia Cove is a fictional concept property, so by default the request
   form runs in "concept mode": it validates and summarises a stay but sends
   nothing anywhere. Point BOOKING_ENDPOINT at a real booking engine (a URL
   accepting a JSON POST) to switch the form to live submissions. Optionally
   set BOOKING_EMAIL to offer a mailto hand-off from the concept summary. */

export const BOOKING_ENDPOINT = '';
export const BOOKING_EMAIL = '';
export const MAX_NIGHTS = 21;

/* Optional GLB / glTF 2.0 props to load on start (visual only).
   Example: { name: 'Totem', url: 'assets/hotel/models/totem.glb', position: [-19, 0, 5], rotationY: 0, scale: 1 }
   Models are Y-up and in metres; add colliders in layout.js if they should block guests. */
export const CUSTOM_GLBS = [];

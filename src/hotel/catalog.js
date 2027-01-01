/* Facilities, quick-travel destinations, tour chapters and booking options. */

import { ROOMS } from './data.js';
import { FLOOR_H } from './layout.js';

/* Room stand points live on the upper floor; their look target is authored at
   eye height above that floor and converted to world space here. */
function roomDest(id) {
  const room = ROOMS.find((r) => r.id === id);
  const [lx, ly, lz] = room.dest.look;
  return { x: room.dest.x, z: room.dest.z, look: [lx, FLOOR_H + ly, lz] };
}

export const FACILITIES = {
  reception: {
    kicker: 'Ground floor · Lobby',
    title: 'Reception & concierge',
    text: 'Arrive, exhale and let the cove take over. Our hosts are on hand from first light until late, arranging everything from island transfers to a quiet table for two.',
    facts: [['Hours', '24 hours'], ['Concierge', 'Daily · 07:00 – 23:00'], ['Check-in', 'From 15:00']],
    amenities: ['Welcome coconut & cold towel', 'Island hopping desk', 'Airport transfer coordination', 'Late check-out on request'],
  },
  pool: {
    kicker: 'Courtyard · Ground floor',
    title: 'The Cove Pool',
    text: 'A 15-metre swimming pool held between the lobby, the restaurant and a wall of tropical planting. Loungers, parasols and poolside service keep the afternoon effortless.',
    facts: [['Hours', '06:30 – 22:00'], ['Length', '15 m · 1.35 m deep'], ['Temperature', 'Unheated, sun-warmed'], ['Towels', 'Provided at the deck']],
    amenities: ['Sun loungers & parasols', 'Poolside lunch and cocktails', 'Private cabana daybeds', 'Fresh fruit at 16:00 daily'],
  },
  restaurant: {
    kicker: 'East wing · Ground floor',
    title: 'Salt & Palm',
    text: 'Coastal Philippine cooking over coconut charcoal, with produce from the morning market and herbs cut from the courtyard garden. Open to the pool, built for long lunches.',
    facts: [['Breakfast', '06:30 – 10:30'], ['Lunch', '12:00 – 15:00'], ['Dinner', '18:00 – 22:30'], ['Dress', 'Resort relaxed']],
    amenities: ['Wood-fired grill & raw bar', 'Plantation rum bar', 'Chef’s tasting menu nightly', 'Vegetarian & vegan menus'],
    menu: [
      ['Kinilaw of line-caught tuna', 'coconut vinegar · cucumber · shallot', '18'],
      ['Charred prawns, calamansi butter', 'garlic rice · charred lime', '26'],
      ['Whole snapper, banana leaf', 'lemongrass · ginger · burnt spring onion', '38'],
      ['Coconut panna cotta', 'mango · toasted rice · basil', '12'],
    ],
  },
  spa: {
    kicker: 'North wing · Ground floor',
    title: 'Halia Spa',
    text: 'A low-lit sanctuary of stone, oiled teak and the scent of frangipani. Treatments draw on local hilot traditions and house-blended coconut and ylang-ylang oils.',
    facts: [['Hours', '09:00 – 20:00'], ['Treatment rooms', 'Three suites'], ['Arrival', 'Please arrive 20 min early'], ['Booking', 'Same-day, subject to availability']],
    amenities: ['Traditional hilot massage', 'Coconut & ylang-ylang rituals', 'Couples’ suite with soaking tub', 'Herbal tea lounge'],
  },
  gym: {
    kicker: 'North wing · Ground floor',
    title: 'Fitness pavilion',
    text: 'A light, open studio with Technogym cardio, free weights and a turf lane for functional training. Sunrise yoga is held on the pool deck three mornings a week.',
    facts: [['Hours', '24 hours · key card'], ['Equipment', 'Cardio · free weights · turf'], ['Yoga', 'Tue / Thu / Sat · 06:30'], ['Water', 'Chilled still & sparkling']],
    amenities: ['Technogym cardio deck', 'Rack & free weights', 'Mats, bands and kettlebells', 'Pool towels & cold water'],
  },
  library: {
    kicker: 'West wing · Ground floor',
    title: 'The Reading Room',
    text: 'A quiet, book-lined room for rainy afternoons and slow mornings. Art, architecture, regional cookery and a shelf of well-travelled novels, plus a games table after dark.',
    facts: [['Hours', '07:00 – 23:00'], ['Collection', 'Art · cookery · fiction'], ['Seating', 'Deep armchairs & window desks'], ['Honesty pantry', 'Coffee, tea & pastries']],
    amenities: ['Curated art & travel library', 'Board games & cards', 'Honesty coffee bar', 'Garden window seats'],
  },
};

const LISTED_DESTINATIONS = [
  { id: 'arrival', label: 'Arrival forecourt', group: 'Arrival', floor: 0, zone: 'forecourt', x: -24.3, z: 21.3, look: [-24.3, 1.72, 8], icon: 'gate', blurb: 'The porte-cochère and main entrance.' },
  { id: 'lobby', label: 'Lobby', group: 'Arrival', floor: 0, zone: 'lobby', x: -23.4, z: 8.2, look: [-19.4, 1.55, -2.4], icon: 'lobby', blurb: 'Soaring teak roof, woven pendants and a view straight through to the pool.' },
  { id: 'reception', label: 'Reception', group: 'Ground floor', floor: 0, zone: 'lobby', x: -21.1, z: 5.0, look: [-17.4, 1.32, 4.6], icon: 'bell', blurb: 'Check-in, concierge and island arrangements.' },
  { id: 'pool', label: 'Cove Pool', group: 'Ground floor', floor: 0, zone: 'pool', x: 10.4, z: 4.9, look: [-1.2, 1.0, -5.4], icon: 'wave', blurb: 'The 15-metre pool at the heart of the resort.' },
  { id: 'restaurant', label: 'Salt & Palm', group: 'Ground floor', floor: 0, zone: 'restaurant', x: 19.6, z: 5.3, look: [24.4, 1.25, -8.4], icon: 'dining', blurb: 'Coastal Philippine cooking, open to the pool.' },
  { id: 'spa', label: 'Halia Spa', group: 'Ground floor', floor: 0, zone: 'spa', x: -7.0, z: -23.8, look: [-7.9, 1.15, -28.4], icon: 'lotus', blurb: 'Three treatment suites and a herbal tea lounge.' },
  { id: 'gym', label: 'Fitness pavilion', group: 'Ground floor', floor: 0, zone: 'gym', x: 5.7, z: -23.8, look: [8.7, 1.15, -28.0], icon: 'fitness', blurb: 'Cardio, free weights and a turf lane.' },
  { id: 'library', label: 'The Reading Room', group: 'Ground floor', floor: 0, zone: 'library', x: -25.6, z: -12.1, look: [-25.3, 1.25, -18.6], icon: 'book', blurb: 'Books, deep armchairs and an honesty coffee bar.' },
  { id: 'lift', label: 'Lift to rooms', group: 'Ground floor', floor: 0, zone: 'passage', x: -18.1, z: -17.1, look: [-18.1, 1.45, -19.2], icon: 'lift', blurb: 'Panoramic lift to the guest corridors.' },
  { id: 'deluxe-302', label: 'Deluxe Pool 302', group: 'Rooms', floor: 1, zone: 'deluxe-302', ...roomDest('deluxe-302'), icon: 'bed', blurb: '54 m² · pool courtyard view.' },
  { id: 'standard-202', label: 'Garden Standard 202', group: 'Rooms', floor: 1, zone: 'standard-202', ...roomDest('standard-202'), icon: 'bed', blurb: '38 m² · garden view.' },
  { id: 'suite-aurelia', label: 'Suite Aurelia', group: 'Suites', floor: 1, zone: 'suite-aurelia', ...roomDest('suite-aurelia'), icon: 'suite', blurb: '86 m² · sunset garden and daybed.' },
  { id: 'suite-azure', label: 'Suite Azure', group: 'Suites', floor: 1, zone: 'suite-azure', ...roomDest('suite-azure'), icon: 'suite', blurb: '149 m² · the signature corner suite.' },
  { id: 'upper-lounge', label: 'Upper gallery', group: 'Suites', floor: 1, zone: 'corridor', x: 0.0, z: -29.0, look: [0.0, 4.75, -24.0], icon: 'lift', blurb: 'The first-floor gallery overlooking the courtyard.' },
];

/* Every modelled room can be jumped to directly: the editorial picks above
   are kept, and any remaining rooms are inserted before the upper gallery. */
export const DESTINATIONS = (() => {
  const out = LISTED_DESTINATIONS.slice();
  const upperAt = out.findIndex((d) => d.id === 'upper-lounge');
  for (const room of ROOMS) {
    if (out.some((d) => d.id === room.id)) continue;
    out.splice(upperAt, 0, {
      id: room.id,
      label: room.name,
      group: 'Rooms',
      floor: 1,
      zone: room.id,
      ...roomDest(room.id),
      icon: 'bed',
      blurb: `${room.facts.size} m² · ${room.facts.view}.`,
    });
  }
  return out;
})();

export const TOUR_STEPS = [
  {
    id: 'arrival', zone: 'exterior', duration: 7.2, ease: 'power2.inOut',
    from: [34, 21, 42], to: [20, 11.5, 37], lookFrom: [0, 3.2, -5], lookTo: [0, 3.0, -6],
    kicker: 'Aurelia Cove · Palawan', title: 'A quiet cove, beautifully lived.', body: 'Two acres of tropical garden, a single swimming pool, and thirty-eight keys wrapped around it.',
  },
  {
    id: 'courtyard', zone: 'exterior', duration: 6.6, ease: 'power1.inOut',
    from: [15.5, 5.4, 19.5], to: [9.0, 3.1, 11.5], lookFrom: [0, 2.2, -6], lookTo: [-2, 1.8, -6],
    kicker: 'The courtyard', title: 'Everything opens to the water.', body: 'Lobby, restaurant and spa all face the pool, so the whole resort breathes as one room.',
  },
  {
    id: 'lobby', zone: 'lobby', duration: 7.0, ease: 'power2.inOut',
    from: [-24.1, 2.05, 12.2], to: [-23.6, 1.72, 6.6], lookFrom: [-19.6, 2.3, -3], lookTo: [-19.2, 1.55, -4.6],
    kicker: 'The lobby', title: 'A cathedral of teak and woven light.', body: 'Hand-placed rattan pendants float beneath a seven-metre ceiling; the pool glows straight ahead.',
  },
  {
    id: 'restaurant', zone: 'restaurant', duration: 6.2, ease: 'power1.inOut',
    from: [20.2, 2.0, 6.4], to: [21.0, 1.8, 2.0], lookFrom: [24.2, 1.6, -6], lookTo: [25.2, 1.25, -9.5],
    kicker: 'Salt & Palm', title: 'Coastal cooking, poolside.', body: 'Coconut charcoal, line-caught fish and garden herbs, served under slow-turning fans.',
  },
  {
    id: 'pool', zone: 'exterior', duration: 6.0, ease: 'power1.inOut',
    from: [11.8, 2.3, 6.6], to: [9.6, 1.9, 3.2], lookFrom: [-1.4, 0.9, -6.2], lookTo: [-4.2, 1.15, -8.6],
    kicker: 'Afternoon', title: 'Find your lounger.', body: 'Fifteen metres of still water, dappled shade and nothing on the agenda.',
  },
  {
    id: 'suite', zone: 'suite-azure', floor: 1, duration: 6.8, ease: 'power2.inOut',
    from: [25.4, 5.55, 4.1], to: [24.4, 5.05, 2.1], lookFrom: [20.0, 4.85, -1.4], lookTo: [19.4, 4.8, -3.2],
    kicker: 'Suite Azure · 149 m²', title: 'Wake up to the whole cove.', body: 'A corner living room, a bed dressed in washed linen and sliding walls that disappear into the garden.',
  },
  {
    id: 'farewell', zone: 'exterior', duration: 5.4, ease: 'power2.inOut',
    from: [11.5, 3.0, 12.8], to: [8.4, 2.0, 7.9], lookFrom: [-1.0, 1.9, -6.0], lookTo: [-4.0, 1.5, -4.2],
    kicker: 'Your turn', title: 'The cove is yours to explore.', body: 'Wander freely, step into any room, or ask the lift to take you upstairs.',
  },
];

export const INTRO_STEPS = [
  {
    zone: 'exterior', duration: 5.8, ease: 'power2.inOut',
    from: [39, 25, 39], to: [17, 10.5, 32], lookFrom: [0, 3.2, -5], lookTo: [-7, 3.0, -1],
  },
  {
    zone: 'exterior', duration: 4.6, ease: 'power2.inOut',
    from: [17, 10.5, 32], to: [-22.4, 3.6, 22.6], lookFrom: [-7, 3.0, -1], lookTo: [-24.2, 2.4, 11.5],
  },
  {
    zone: 'lobby', duration: 4.8, ease: 'power2.inOut',
    from: [-22.4, 3.6, 22.6], to: [-23.6, 1.76, 7.6], lookFrom: [-24.2, 2.4, 11.5], lookTo: [-19.6, 1.55, -3.8],
  },
];

export const QUALITY_PRESETS = {
  auto: { label: 'Auto', pixelRatio: 'auto', shadows: 'auto', shadowSize: 2048, detail: 'auto', exposure: 1.0 },
  low: { label: 'Low', pixelRatio: 0.6, shadows: false, shadowSize: 512, detail: 'low', exposure: 1.04, fast: true },
  medium: { label: 'Medium', pixelRatio: 1.0, shadows: true, shadowSize: 1024, detail: 'medium', exposure: 1.0 },
  high: { label: 'High', pixelRatio: 1.75, shadows: true, shadowSize: 2048, detail: 'high', exposure: 1.0 },
};

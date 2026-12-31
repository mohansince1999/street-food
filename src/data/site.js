// Facts about the restaurant that are not tied to one dish.

export const STATS = [
  { value: 7, suffix: 'am', label: 'The first sheet is rolled' },
  { value: 42, suffix: 'kg', label: 'Of pasta made by hand each day' },
  { value: 6, suffix: '', label: 'Worlds on one turning board' },
  { value: 0, suffix: '', label: 'Jars, tins or shortcuts' },
];

export const HOURS = [
  ['Tue–Thu', '12:00–22:30'],
  ['Fri–Sat', '12:00–23:30'],
  ['Sun', '12:00–21:00'],
  ['Mon', 'Closed for rolling'],
];

export const CONTACT = {
  address: ['14 Via del Forno', 'Your City, 00100'],
  phone: '+00 000 000 0000',
  email: 'tavola@volta.example',
};

// Ingredients drifting around the big wordmark in the footer: x / y in % of the footer, size in vw.
export const FOOTER_FLOATS = [
  { img: 'ing-tomato', x: 9, y: 30, size: 8, rot: -12 },
  { img: 'ing-chilli', x: 52, y: 22, size: 5, rot: 8 },
  { img: 'ing-basil-2', x: 90, y: 28, size: 8, rot: 14 },
  { img: 'ing-parmesan', x: 16, y: 72, size: 5, rot: -10 },
  { img: 'ing-lemon', x: 81, y: 66, size: 5, rot: 20 },
];

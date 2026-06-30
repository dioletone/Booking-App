// Translation layer between Postgres rows (snake_case, `id`) and the Mongo-shaped
// contract the React client already depends on (camelCase, `_id`, nested objects).
// Keep this the single source of truth for shape conversion so controllers stay thin.

const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const toSnake = (s) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());

// Recursively reshape a DB row (or array / nested embed) into the client contract:
//   * `id` -> `_id`
//   * snake_case keys -> camelCase
//   * keys already prefixed with `_` (e.g. room-number `_id`) are left untouched
//   * Dates and primitives pass through
export function toClient(value) {
  if (Array.isArray(value)) return value.map(toClient);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const key = k === 'id' ? '_id' : k.startsWith('_') ? k : toCamel(k);
      out[key] = toClient(v);
    }
    return out;
  }
  return value;
}

// Build a snake_case insert/update row from a camelCase request body, restricted
// to an explicit whitelist so unknown fields never hit the database.
export function toRow(body, allowedCamelKeys) {
  const row = {};
  for (const k of allowedCamelKeys) {
    if (body[k] !== undefined) row[toSnake(k)] = body[k];
  }
  return row;
}

// ── Entity serializers (DB row -> client) ──────────────────────────────
export const serializeUser = (row) => {
  if (!row) return row;
  const u = toClient(row);
  delete u.password; // never leak the hash
  return u;
};

export const serializeHotel = toClient;
export const serializeRoom = toClient;
export const serializeComment = toClient;

// Bookings flatten guests in Postgres but the client expects guests.{adults,children}.
export const serializeBooking = (row) => {
  if (!row) return row;
  const b = toClient(row);
  b.guests = { adults: b.guestsAdults ?? 0, children: b.guestsChildren ?? 0 };
  delete b.guestsAdults;
  delete b.guestsChildren;
  return b;
};
export const serializeBookings = (rows) => (rows || []).map(serializeBooking);

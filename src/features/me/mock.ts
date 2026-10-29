/**
 * Placeholder usage numbers shown as the identity block's second line on the
 * Me page ("used for X days, Y records"). The prototype has no account/API
 * yet, so the page reads from here — swap in the profile/records API when it
 * lands (docs/responsive.md §3.2.7).
 */
export const meUsage = {
  /** Days since the user's first record */
  daysUsed: 128,
  /** Total records (fragments) recorded so far */
  recordCount: 1024,
};

/**
 * Placeholder nickname shown under the avatar on the Me page. It is data,
 * not copy (like the avatar image), so it lives here and is read directly —
 * no i18n key. Swap in the profile API when it lands.
 */
export const mockNickname = 'Vyckey';

/**
 * Placeholder avatar image for the prototype — there is no account yet, so
 * the Me page shows this stock portrait instead of the placeholder glyph.
 */
export const mockAvatarSource = {
  uri: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80',
};

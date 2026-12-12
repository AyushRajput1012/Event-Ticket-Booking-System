/**
 * Source of "now" for business rules (upcoming events, past-event checks).
 * Tests can stub `clock.now` to control time.
 */
export const clock = {
  now: (): Date => new Date(),
};

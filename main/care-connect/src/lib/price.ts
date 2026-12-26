export const seekerPrice = (mrp: number) => Math.max(1, Math.round(mrp * 0.3));

/** What this person pays: approved NGOs pay nothing, everyone else the seeker price. */
export const priceFor = (m: { mrp: number; priceForSeeker?: number }, role?: string) =>
  role === "ngo" ? 0 : (m.priceForSeeker ?? seekerPrice(m.mrp));

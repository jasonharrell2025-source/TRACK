// Single source of pricing truth for the backend. Mirrors docs/api-spec.md → ServiceStatus.pricing.
export const PRICING = { unlock_cents: 100, per_minute_cents: 35, currency: 'USD', tax_inclusive: true, min_wallet_cents_to_start: 100 };
export function rideCost(durationS, p = PRICING) {
  const minutes = Math.max(1, Math.ceil(durationS / 60));
  return { unlock_cents: p.unlock_cents, minutes, per_minute_cents: p.per_minute_cents, total_cents: p.unlock_cents + minutes * p.per_minute_cents };
}

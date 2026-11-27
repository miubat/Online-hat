// FR-27: ready-made price buttons, so a farmer rarely has to type a price.
// Prices are rounded to easy numbers (to 50 above ৳1000, to 5 above ৳100).

function niceRound(x) {
  const step = x >= 1000 ? 50 : x >= 100 ? 5 : 1;
  return Math.round(x / step) * step;
}

// Up to 3 easy prices strictly between low and high, at the given points (0..1)
function between(low, high, points) {
  const prices = points.map((p) => niceRound(low + (high - low) * p)).filter((v) => v > low && v < high);
  return [...new Set(prices)];
}

// First offer: a bit below the seller's price (5%, 10%, 15% less), never below half
export const firstOfferPrices = (listPrice) =>
  between(listPrice / 2, listPrice, [0.9, 0.8, 0.7]).filter((v) => v >= listPrice / 2);

// Wanted board: a seller's offer, starting at their own price (never above the buyer's highest)
export function rfqOfferPrices(ownPrice, maxPrice) {
  const top = maxPrice ? Math.min(ownPrice, maxPrice) : ownPrice;
  return [top, ...between(top / 2, top, [0.95, 0.9])];
}

// Seller's counter: between the buyer's price and the seller's own price
export const sellerCounterPrices = (buyerPrice, listPrice) => between(buyerPrice, listPrice + 0.01, [0.75, 0.5, 0.25]);

// Buyer's last price: between the buyer's own last price and the seller's counter
export const buyerCounterPrices = (ownLast, sellerPrice) => between(ownLast, sellerPrice, [0.25, 0.5, 0.75]);

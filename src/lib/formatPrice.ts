export function formatMenuPrice(price: number, unsetLabel = 'Price not set'): string {
  return price > 0 ? `₹${price.toLocaleString('en-IN')}` : unsetLabel;
}

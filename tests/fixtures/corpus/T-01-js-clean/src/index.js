export function greet(name) {
  const safeName = String(name ?? 'world').trim();
  return `Hello, ${safeName}!`;
}

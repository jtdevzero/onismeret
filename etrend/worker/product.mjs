export function normalizeBarcode(input) {
  if (typeof input !== 'string') return null;
  const code = input.trim().replace(/\s+/g, '');
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) return null;
  const digits = [...code].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((total, digit, index) => total + digit * (index % 2 ? 1 : 3), 0);
  return (10 - sum % 10) % 10 === check ? code : null;
}

export function readProduct(response, code) {
  const product = response?.product;
  const name = typeof product?.product_name === 'string' ? product.product_name.trim().slice(0, 180) : '';
  if (!name) return null;
  const brands = typeof product.brands === 'string' ? product.brands.trim().slice(0, 160) : '';
  const quantity = typeof product.quantity === 'string' ? product.quantity.trim().slice(0, 80) : '';
  return { code, name, brands, quantity, source: 'https://world.openfoodfacts.org/product/' + code };
}

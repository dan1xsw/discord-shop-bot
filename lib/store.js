const fs = require('node:fs');
const path = require('node:path');

const DATA_PATH = path.join(__dirname, '..', 'data', 'products.json');

function load() {
  if (!fs.existsSync(DATA_PATH)) return { products: [] };
  try {
    return JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
  } catch {
    return { products: [] };
  }
}

function save(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

function getProducts() {
  return load().products;
}

function findProduct(id) {
  return load().products.find(p => p.id === id.toLowerCase());
}

function addProduct(product) {
  const data = load();
  data.products.push(product);
  save(data);
}

function removeProduct(id) {
  const data = load();
  const before = data.products.length;
  data.products = data.products.filter(p => p.id !== id.toLowerCase());
  save(data);
  return data.products.length < before;
}

function decrementStock(id) {
  const data = load();
  const p = data.products.find(p => p.id === id.toLowerCase());
  if (!p) return false;
  if (p.stock === -1) return true; // unlimited
  if (p.stock <= 0) return false;
  p.stock -= 1;
  save(data);
  return true;
}

module.exports = { getProducts, findProduct, addProduct, removeProduct, decrementStock };

// Public product browsing: categories, search/filter/sort/pagination, product details.
import { HttpError, json, readNumber } from '../lib/http.js';
import { likePattern, loadTags, mapProduct, PRODUCT_SELECT } from '../lib/products.js';

const SORTS = {
  newest: 'p.created_at DESC, p.name',
  popular: 'p.reviews_count DESC, p.name',
  rating: 'p.rating DESC, p.reviews_count DESC, p.name',
  price_asc: 'p.price ASC, p.name',
  price_desc: 'p.price DESC, p.name',
  name: 'p.name COLLATE NOCASE ASC',
};

// Category list with the number of available products in each (JOIN + COUNT + GROUP BY).
export async function listCategories(env) {
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.slug, c.name, c.description, c.image, COUNT(p.id) AS product_count
       FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.available = 1
      GROUP BY c.id ORDER BY c.id`,
  ).all();
  return json({ categories: results.map((row) => ({ ...row, productCount: row.product_count })) });
}

// GET /api/products?q=&category=&tag=&minPrice=&maxPrice=&sort=&page=&pageSize=
export async function listProducts(env, url) {
  const params = url.searchParams;
  const where = ['p.available = 1'];
  const values = [];

  const keyword = (params.get('q') || '').trim().slice(0, 100);
  if (keyword) {
    where.push("(p.name LIKE ? ESCAPE '!' OR p.description LIKE ? ESCAPE '!' OR p.materials LIKE ? ESCAPE '!')");
    values.push(likePattern(keyword), likePattern(keyword), likePattern(keyword));
  }
  if (params.get('category')) {
    where.push('c.slug = ?');
    values.push(params.get('category'));
  }
  if (params.get('tag')) {
    where.push('p.id IN (SELECT pt.product_id FROM product_tags pt JOIN tags t ON t.id = pt.tag_id WHERE t.name = ?)');
    values.push(params.get('tag'));
  }
  const minPrice = Number(params.get('minPrice'));
  const maxPrice = Number(params.get('maxPrice'));
  if (params.get('minPrice') && Number.isFinite(minPrice)) {
    where.push('p.price >= ?');
    values.push(minPrice);
  }
  if (params.get('maxPrice') && Number.isFinite(maxPrice)) {
    where.push('p.price <= ?');
    values.push(maxPrice);
  }

  // The sort comes from a fixed list, never straight from the URL.
  const orderBy = SORTS[params.get('sort')] || SORTS.popular;
  const pageSize = readNumber(params.get('pageSize'), 12, 1, 100);
  const filter = `FROM products p JOIN categories c ON c.id = p.category_id WHERE ${where.join(' AND ')}`;

  const { total } = await env.DB.prepare(`SELECT COUNT(*) AS total ${filter}`).bind(...values).first();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = readNumber(params.get('page'), 1, 1, pages);

  const { results } = await env.DB.prepare(
    `${PRODUCT_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
  )
    .bind(...values, pageSize, (page - 1) * pageSize)
    .all();

  const tags = await loadTags(env, results.map((row) => row.id));
  return json({ items: results.map((row) => mapProduct(row, tags[row.id])), total, page, pages, pageSize });
}

export async function getProduct(env, id) {
  const row = await env.DB.prepare(`${PRODUCT_SELECT} WHERE p.id = ? AND p.available = 1`).bind(id).first();
  if (!row) throw new HttpError(404, 'Product not found.');
  const tags = await loadTags(env, [row.id]);
  return json({ product: mapProduct(row, tags[row.id]) });
}

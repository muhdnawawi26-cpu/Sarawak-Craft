// Turning database rows into the JSON the storefront uses.
import { placeholders } from './http.js';

// Product rows are always selected with these joins, so category and artisan names come with them.
export const PRODUCT_SELECT = `SELECT p.*, c.slug AS category_slug, c.name AS category_name, a.name AS artisan_name
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN artisans a ON a.id = p.artisan_id`;

export async function loadTags(env, productIds) {
  const byProduct = {};
  if (productIds.length === 0) return byProduct;

  const { results } = await env.DB.prepare(
    `SELECT pt.product_id, t.name FROM product_tags pt JOIN tags t ON t.id = pt.tag_id
      WHERE pt.product_id IN ${placeholders(productIds)} ORDER BY t.name`,
  )
    .bind(...productIds)
    .all();
  for (const row of results) {
    if (!byProduct[row.product_id]) byProduct[row.product_id] = [];
    byProduct[row.product_id].push(row.name);
  }
  return byProduct;
}

export function mapProduct(row, tags = []) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price,
    stock: row.stock,
    image: row.image,
    available: row.available === 1,
    category: row.category_slug,
    categoryName: row.category_name,
    artisanId: row.artisan_id,
    artisanName: row.artisan_name,
    materials: row.materials,
    size: row.size,
    featured: row.featured === 1,
    rating: row.rating,
    reviews: row.reviews_count,
    tags,
  };
}

// Escapes ! % and _ (with ! as the escape character) so a search for "100%" is not treated as a wildcard.
export function likePattern(text) {
  return `%${text.replace(/[!%_]/g, '!$&')}%`;
}

export const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

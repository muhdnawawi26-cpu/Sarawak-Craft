import { useEffect, useRef, useState } from 'react';
import { checkProduct } from '../../../../shared/validation.js';
import { api, uploadImage } from '../../api';
import Field, { inputProps } from '../../components/Field';
import Pager from '../../components/Pager';
import { useShop } from '../../context/ShopContext';
import { artisans } from '../../data/artisans';
import { formatPrice } from '../../format';
import useApiList from './useApiList';

const LOW_STOCK = 5;

function ProductForm({ product, onClose, onSaved }) {
  const { categories, showToast } = useShop();
  const isNew = !product.id;
  const [form, setForm] = useState({
    name: product.name || '',
    description: product.description || '',
    categoryId: categories.find((item) => item.slug === product.category)?.id || categories[0]?.id || '',
    artisanId: product.artisanId || '',
    price: product.price ?? '',
    stock: product.stock ?? '',
    materials: product.materials || '',
    size: product.size || '',
    tags: (product.tags || []).join(', '),
    image: product.image || '',
    available: product.available ?? true,
    featured: product.featured ?? false,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const firstField = useRef(null);

  useEffect(() => {
    firstField.current?.focus();
    function onKey(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function change(event) {
    const { name, value, type, checked } = event.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  async function handleFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    // Quick checks in the browser; the server checks the real file type and size again.
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrors({ ...errors, image: 'Choose a JPG, PNG or WebP image.' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors({ ...errors, image: 'The image must be 2 MB or smaller.' });
      return;
    }
    try {
      const data = await uploadImage(file);
      setForm({ ...form, image: data.image });
      setErrors({ ...errors, image: undefined });
    } catch (problem) {
      setErrors({ ...errors, image: problem.message });
    }
  }

  async function submit(event) {
    event.preventDefault();
    const found = checkProduct(form);
    if (!form.image) found.image = 'Upload an image for this product.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      const body = { ...form, categoryId: Number(form.categoryId), tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean) };
      await api(isNew ? '/admin/products' : `/admin/products/${product.id}`, { method: isNew ? 'POST' : 'PUT', body });
      showToast(isNew ? 'Product created.' : 'Product updated.');
      onSaved();
    } catch (problem) {
      setErrors(problem.fields || {});
      showToast(problem.message, 'info');
    } finally {
      setBusy(false);
    }
  }

  const props = (name) => inputProps(name, form, errors, change);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/60 p-4">
      <form role="dialog" aria-modal="true" aria-label={isNew ? 'New product' : `Edit ${product.name}`} onSubmit={submit} noValidate className="card my-8 grid w-full max-w-2xl gap-4 bg-white p-6 sm:grid-cols-2">
        <h2 className="text-2xl font-bold sm:col-span-2">{isNew ? 'New product' : 'Edit product'}</h2>
        <div className="sm:col-span-2">
          <Field label="Name (3–100 characters)" name="name" error={errors.name}>
            <input {...props('name')} ref={firstField} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Description (20–1000 characters)" name="description" error={errors.description}>
            <textarea {...props('description')} rows={4} />
          </Field>
        </div>
        <Field label="Category" name="categoryId" error={errors.categoryId}>
          <select {...props('categoryId')}>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Made by" name="artisanId" error={errors.artisanId}>
          <select {...props('artisanId')}>
            <option value="">Not listed</option>
            {artisans.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Price (RM)" name="price" error={errors.price}>
          <input {...props('price')} inputMode="decimal" placeholder="189.90" />
        </Field>
        <Field label="Stock (0–9999)" name="stock" error={errors.stock}>
          <input {...props('stock')} inputMode="numeric" placeholder="10" />
        </Field>
        <Field label="Materials" name="materials">
          <input {...props('materials')} maxLength={100} />
        </Field>
        <Field label="Size" name="size">
          <input {...props('size')} maxLength={100} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Tags (separated by commas)" name="tags" error={errors.tags}>
            <input {...props('tags')} placeholder="Handwoven, Iban, Gift idea" />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="file" className="label">Image (JPG, PNG or WebP, up to 2 MB)</label>
          <div className="flex items-center gap-4">
            {form.image && <img src={form.image} alt="" className="h-16 w-20 rounded-lg object-cover" />}
            <input id="file" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} className="text-sm" />
          </div>
          {errors.image && <p className="mt-1 text-xs text-maroon">{errors.image}</p>}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="available" checked={form.available} onChange={change} className="accent-maroon" /> Available in the shop
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="featured" checked={form.featured} onChange={change} className="accent-maroon" /> Featured on the home page
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" disabled={busy} className="btn btn-primary px-5 py-2.5">{busy ? 'Saving…' : 'Save product'}</button>
          <button type="button" onClick={onClose} className="btn btn-outline px-5 py-2.5">Cancel</button>
        </div>
      </form>
    </div>
  );
}

export default function Products() {
  const { categories, loadCatalog } = useShop();
  const [filters, setFilters] = useState({ q: '', category: '', lowStock: '', page: 1 });
  const [editing, setEditing] = useState(null); // a product object, or {} for a new one
  const { data, error, reload } = useApiList('/admin/products', filters);

  function change(event) {
    const { name, value, type, checked } = event.target;
    setFilters({ ...filters, [name]: type === 'checkbox' ? (checked ? '1' : '') : value, page: 1 });
  }

  return (
    <div className="space-y-4">
      <form className="card grid items-end gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="q" className="label">Search</label>
          <input id="q" name="q" value={filters.q} onChange={change} placeholder="Product name" className="input" />
        </div>
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select id="category" name="category" value={filters.category} onChange={change} className="input">
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>{item.name}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-3 text-sm">
          <input type="checkbox" name="lowStock" checked={filters.lowStock === '1'} onChange={change} className="accent-maroon" /> Low stock only
        </label>
        <button type="button" onClick={() => setEditing({})} className="btn btn-primary">New product</button>
      </form>

      {error && <p role="alert" className="text-maroon">{error}</p>}
      {data && (
        <div className="card overflow-x-auto p-4">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-muted">
              <tr><th className="py-2 font-medium">Product</th><th className="font-medium">Category</th><th className="font-medium">Price</th><th className="font-medium">Stock</th><th className="font-medium">Shown</th><th /></tr>
            </thead>
            <tbody>
              {data.items.map((product) => (
                <tr key={product.id} className="border-t border-beige">
                  <td className="py-2">
                    <div className="flex items-center gap-3">
                      <img src={product.image} alt="" className="h-10 w-12 rounded object-cover" />
                      <span className="font-medium text-ink">{product.name}</span>
                    </div>
                  </td>
                  <td>{product.categoryName}</td>
                  <td>{formatPrice(product.price)}</td>
                  <td className={product.stock <= LOW_STOCK ? 'font-semibold text-maroon' : ''}>{product.stock}</td>
                  <td>{product.available ? 'Yes' : 'Hidden'}</td>
                  <td className="text-right"><button type="button" onClick={() => setEditing(product)} className="btn btn-outline px-3 py-1.5 text-xs">Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.items.length === 0 && <p className="py-8 text-center text-muted">No products match.</p>}
          <Pager page={data.page} pages={data.pages} total={data.total} onPage={(page) => setFilters({ ...filters, page })} />
        </div>
      )}

      {editing && (
        <ProductForm
          product={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
            loadCatalog(); // the shop pages show the new price and stock straight away
          }}
        />
      )}
    </div>
  );
}

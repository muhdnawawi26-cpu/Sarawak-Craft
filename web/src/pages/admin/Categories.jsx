import { useState } from 'react';
import { api } from '../../api';
import Field from '../../components/Field';
import { useShop } from '../../context/ShopContext';
import useApiList from './useApiList';

export default function Categories() {
  const { showToast, loadCatalog } = useShop();
  const { data, reload } = useApiList('/categories', {});
  const [editing, setEditing] = useState(null); // { id, name, description } or { id: null } for a new one
  const [errors, setErrors] = useState({});

  async function save(event) {
    event.preventDefault();
    try {
      const path = editing.id ? `/admin/categories/${editing.id}` : '/admin/categories';
      await api(path, { method: editing.id ? 'PUT' : 'POST', body: { name: editing.name, description: editing.description } });
      showToast('Category saved.');
      setEditing(null);
      setErrors({});
      reload();
      loadCatalog();
    } catch (problem) {
      setErrors(problem.fields || {});
      showToast(problem.message, 'info');
    }
  }

  async function remove(category) {
    if (!window.confirm(`Delete "${category.name}"?`)) return;
    try {
      await api(`/admin/categories/${category.id}`, { method: 'DELETE' });
      showToast('Category deleted.', 'info');
      reload();
      loadCatalog();
    } catch (problem) {
      showToast(problem.message, 'info'); // for example: the category still has products
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Categories</h2>
          <button type="button" onClick={() => setEditing({ id: null, name: '', description: '' })} className="btn btn-primary px-4 py-2">New category</button>
        </div>
        {editing && (
          <form onSubmit={save} className="mt-4 grid gap-3 rounded-xl bg-ivory p-4 sm:grid-cols-2">
            <Field label="Name" name="name" error={errors.name}>
              <input id="name" value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} className="input" />
            </Field>
            <Field label="Description" name="description">
              <input id="description" value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} className="input" />
            </Field>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="btn btn-primary px-4 py-2">Save</button>
              <button type="button" onClick={() => setEditing(null)} className="btn btn-outline px-4 py-2">Cancel</button>
            </div>
          </form>
        )}
        {data && (
          <ul className="mt-4 divide-y divide-beige">
            {data.categories.map((category) => (
              <li key={category.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-semibold text-ink">{category.name}</p>
                  <p className="text-xs text-muted">{category.productCount} available product(s)</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setEditing({ id: category.id, name: category.name, description: category.description })} className="btn btn-outline px-3 py-1.5 text-xs">Edit</button>
                  <button type="button" onClick={() => remove(category)} className="btn btn-outline px-3 py-1.5 text-xs">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useShop } from '../context/ShopContext';
import { helpPages } from '../data/content';
import NotFound from './NotFound';

export function HelpPage() {
  const { slug } = useParams();
  const page = helpPages[slug];
  if (!page) return <NotFound />;

  return (
    <>
      <PageHeader title={page.title} crumbs={[{ label: 'Help' }, { label: page.title }]} />
      <section className="container-page max-w-3xl space-y-4 py-12">
        {page.sections.map((section) => (
          <div key={section.heading} className="card p-6">
            <h2 className="text-lg font-bold text-maroon">{section.heading}</h2>
            <p className="mt-2 text-cocoa">{section.text}</p>
          </div>
        ))}
        <p className="pt-4 text-center text-sm text-muted">
          Still need help?{' '}
          <Link to="/contact" className="font-medium text-maroon hover:underline">
            Contact us
          </Link>
        </p>
      </section>
    </>
  );
}

export function Categories() {
  const { categories } = useShop();

  return (
    <>
      <PageHeader
        title="All Categories"
        text="Browse every kind of craft made by our artisans."
        crumbs={[{ label: 'Categories' }]}
      />
      <section className="container-page grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => {
          const count = category.productCount;
          return (
            <Link key={category.slug} to={`/shop?category=${category.slug}`} className="card group overflow-hidden">
              <div className="aspect-[16/10] overflow-hidden">
                <img
                  src={category.image}
                  alt=""
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <h2 className="text-xl font-bold group-hover:text-maroon">{category.name}</h2>
                <p className="mt-1 text-sm text-muted">{category.description}</p>
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-maroon">
                  {count} {count === 1 ? 'product' : 'products'} <ArrowRight size={15} />
                </p>
              </div>
            </Link>
          );
        })}
      </section>
    </>
  );
}

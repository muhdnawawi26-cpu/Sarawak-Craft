import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { articles, findArticle } from '../data/articles';
import { useShop } from '../context/ShopContext';
import NotFound from './NotFound';

export function BlogList() {
  return (
    <>
      <PageHeader
        title="Heritage Stories"
        text="The traditions, people and techniques behind Sarawak's crafts."
        crumbs={[{ label: 'Blog' }]}
      />
      <section className="container-page grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <article key={article.slug} className="card group flex flex-col overflow-hidden">
            <Link to={`/blog/${article.slug}`} className="block aspect-[16/10] overflow-hidden">
              <img
                src={article.image}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </Link>
            <div className="flex flex-1 flex-col p-6">
              <p className="flex items-center gap-2 text-xs text-muted">
                {article.date} <span>•</span> <Clock size={12} /> {article.readTime}
              </p>
              <h2 className="mt-2 text-xl font-bold">
                <Link to={`/blog/${article.slug}`} className="hover:text-maroon">
                  {article.title}
                </Link>
              </h2>
              <p className="mt-2 flex-1 text-sm text-muted">{article.excerpt}</p>
              <Link
                to={`/blog/${article.slug}`}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-maroon hover:gap-2.5"
              >
                Read More <ArrowRight size={16} />
              </Link>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

export function Article() {
  const { slug } = useParams();
  const article = findArticle(slug);
  if (!article) return <NotFound />;

  const { categories } = useShop();
  const category = categories.find((item) => item.slug === article.category);
  const others = articles.filter((item) => item.slug !== article.slug).slice(0, 2);

  return (
    <>
      <PageHeader crumbs={[{ label: 'Blog', to: '/blog' }, { label: article.title }]} />
      <article className="container-page max-w-3xl py-12">
        <p className="flex items-center gap-2 text-sm text-muted">
          {article.date} <span>•</span> <Clock size={14} /> {article.readTime}
        </p>
        <h1 className="mt-3 text-3xl font-bold text-maroon sm:text-4xl">{article.title}</h1>
        <img src={article.image} alt="" className="card mt-8 aspect-[16/9] w-full object-cover" />
        <div className="mt-8 space-y-5 text-lg leading-relaxed text-cocoa">
          {article.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <div className="card bg-lattice mt-10 flex flex-col items-center gap-4 bg-ivory p-6 text-center sm:flex-row sm:text-left">
          <p className="flex-1 font-display text-lg text-ink">Bring this tradition home with our {category ? category.name : 'crafts'}.</p>
          <Link to={category ? `/shop?category=${category.slug}` : '/shop'} className="btn btn-primary">
            Shop {category ? category.name : 'Crafts'}
          </Link>
        </div>

        <h2 className="mt-14 text-2xl font-bold">More Stories</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {others.map((item) => (
            <Link key={item.slug} to={`/blog/${item.slug}`} className="card group flex items-center gap-4 p-4">
              <img src={item.image} alt="" className="h-16 w-20 rounded-lg object-cover" />
              <span className="font-display text-ink group-hover:text-maroon">{item.title}</span>
            </Link>
          ))}
        </div>
      </article>
    </>
  );
}

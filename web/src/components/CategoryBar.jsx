import { Link } from 'react-router-dom';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import Reveal from './Reveal';

export default function CategoryBar() {
  const { categories } = useShop();

  return (
    <section aria-label="Shop by category" className="bg-lattice border-b border-beige bg-ivory">
      <div className="container-page">
        <ul className="no-scrollbar flex snap-x items-stretch overflow-x-auto py-5">
          {categories.map((category, index) => (
            <li key={category.slug} className="snap-start border-r border-gold/40 lg:flex-1">
              <Reveal delay={index * 70}>
              <Link
                to={`/shop?category=${category.slug}`}
                className="group flex w-32 flex-col items-center gap-3 px-2 text-center lg:w-full"
              >
                <span className="h-20 w-20 overflow-hidden rounded-full bg-beige ring-2 ring-beige transition duration-300 group-hover:-translate-y-1 group-hover:ring-gold sm:h-[5.5rem] sm:w-[5.5rem]">
                  <img
                    src={category.image}
                    alt=""
                    className="h-full w-full scale-125 object-cover transition duration-500 group-hover:scale-[1.4]"
                  />
                </span>
                <span className="text-sm leading-tight text-ink group-hover:text-maroon">{category.name}</span>
              </Link>
              </Reveal>
            </li>
          ))}
          <li className="snap-start pl-3">
            <Link
              to="/categories"
              className="flex h-full w-32 flex-col items-center justify-center gap-2 rounded-2xl bg-maroon px-3 py-4 text-center text-cream shadow-md transition hover:-translate-y-1 hover:bg-burgundy"
            >
              <LayoutGrid size={30} />
              <span className="flex items-center gap-1 text-sm leading-tight">
                View All Categories <ArrowRight size={14} className="shrink-0" />
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ArtisanCard from '../components/ArtisanCard';
import Benefits from '../components/Benefits';
import CategoryBar from '../components/CategoryBar';
import HeroCarousel from '../components/HeroCarousel';
import ProductCard from '../components/ProductCard';
import PromoBanner from '../components/PromoBanner';
import Reveal from '../components/Reveal';
import SectionTitle, { RowTitle } from '../components/SectionTitle';
import TrustBar from '../components/TrustBar';
import { articles } from '../data/articles';
import { artisans } from '../data/artisans';
import { useShop } from '../context/ShopContext';

const homeArtisans = artisans.slice(0, 4);
const heritageStories = articles.slice(0, 3);

export default function Home() {
  const { products, catalogState, loadCatalog } = useShop();
  const featuredProducts = products.filter((product) => product.featured && product.stock > 0).slice(0, 4);

  return (
    <>
      <HeroCarousel />
      <CategoryBar />

      <section className="container-page py-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_20rem] xl:grid-cols-[1fr_22rem]">
          <div>
            <Reveal>
              <RowTitle title="Featured Products" linkText="View All Products" linkTo="/shop" />
            </Reveal>
            {catalogState === 'error' && (
              <p className="card p-6 text-center text-sm text-muted">
                We could not load the products.{' '}
                <button type="button" onClick={loadCatalog} className="cursor-pointer font-medium text-maroon underline">
                  Try again
                </button>
              </p>
            )}
            <div className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4">
              {featuredProducts.map((product, index) => (
                <Reveal key={product.id} delay={index * 100} className="h-full">
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2">
            <Reveal direction="right" className="h-full">
              <PromoBanner
                title="Support Local Artisans"
                text="Together we keep Sarawak's heritage alive."
                buttonText="Learn More"
                to="/artisans"
                image="/photos/weavers.jpg"
              />
            </Reveal>
            <Reveal direction="right" delay={150} className="h-full">
              <PromoBanner
                title="Explore Sarawak Culture"
                text="Discover our heritage through traditional crafts."
                buttonText="Discover"
                to="/about"
                image="/photos/hornbill-bird-wide.jpg"
                flip
              />
            </Reveal>
          </div>
        </div>
      </section>

      <TrustBar />

      <section className="bg-lattice border-b border-beige bg-ivory py-16">
        <div className="container-page">
          <Reveal>
            <SectionTitle
              kicker="The hands behind every piece"
              title="Meet Our Local Artisans"
              text="Every handmade creation tells a story. Discover the talented artisans behind Sarawak's traditional craftsmanship."
            />
          </Reveal>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {homeArtisans.map((artisan, index) => (
              <Reveal key={artisan.id} delay={index * 120} className="h-full">
                <ArtisanCard artisan={artisan} />
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <Link to="/artisans" className="btn btn-primary">
              Meet All Artisans <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="container-page py-16">
        <Reveal>
          <SectionTitle
            kicker="Stories from Borneo"
            title="More Than Crafts, A Living Heritage"
            text="Explore the stories, traditions and craftsmanship that make Sarawak unique."
          />
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {heritageStories.map((article, index) => (
            <Reveal key={article.slug} delay={index * 120} className="h-full">
              <article className="card group h-full overflow-hidden">
                <Link to={`/blog/${article.slug}`} className="block aspect-[16/10] overflow-hidden">
                  <img
                    src={article.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </Link>
                <div className="p-6">
                  <h3 className="text-xl font-bold">
                    <Link to={`/blog/${article.slug}`} className="hover:text-maroon">
                      {article.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm text-muted">{article.excerpt}</p>
                  <Link
                    to={`/blog/${article.slug}`}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-maroon hover:gap-2.5 hover:text-burgundy"
                  >
                    Read More <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-t border-beige bg-beige/60 py-14">
        <div className="container-page">
          <Reveal>
            <h2 className="mb-8 text-center text-2xl font-bold text-maroon sm:text-3xl">Why Shop With Us</h2>
          </Reveal>
          <Benefits />
        </div>
      </section>
    </>
  );
}

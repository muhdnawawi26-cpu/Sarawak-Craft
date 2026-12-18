import { Link, useParams } from 'react-router-dom';
import { Hammer, MapPin } from 'lucide-react';
import ArtisanCard from '../components/ArtisanCard';
import PageHeader from '../components/PageHeader';
import ProductCard from '../components/ProductCard';
import { RowTitle } from '../components/SectionTitle';
import { artisans, findArtisan } from '../data/artisans';
import { useShop } from '../context/ShopContext';
import NotFound from './NotFound';

export function ArtisanList() {
  return (
    <>
      <PageHeader
        title="Meet Our Local Artisans"
        text="Every handmade creation tells a story. Discover the talented artisans behind Sarawak's traditional craftsmanship."
        crumbs={[{ label: 'Our Artisans' }]}
      />
      <section className="container-page py-12">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {artisans.map((artisan) => (
            <ArtisanCard key={artisan.id} artisan={artisan} />
          ))}
        </div>
      </section>
    </>
  );
}

export function ArtisanProfile() {
  const { id } = useParams();
  const { products } = useShop();
  const artisan = findArtisan(id);
  if (!artisan) return <NotFound />;

  const theirProducts = products.filter((product) => product.artisanId === artisan.id);

  return (
    <>
      <PageHeader crumbs={[{ label: 'Our Artisans', to: '/artisans' }, { label: artisan.name }]} />
      <section className="container-page grid items-center gap-10 py-12 md:grid-cols-[18rem_1fr]">
        <div className="mx-auto rounded-full bg-gradient-to-br from-gold to-maroon p-1.5">
          <img
            src={artisan.image}
            alt={`Portrait of ${artisan.name}`}
            className="h-64 w-64 rounded-full border-4 border-white object-cover"
          />
        </div>
        <div>
          <p className="font-script text-2xl text-bronze">{artisan.craft}</p>
          <h1 className="text-3xl font-bold text-maroon sm:text-4xl">{artisan.name}</h1>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
            <span className="flex items-center gap-1">
              <MapPin size={15} /> {artisan.location}, Sarawak
            </span>
            <span className="flex items-center gap-1">
              <Hammer size={15} /> {artisan.years} years of craft
            </span>
          </div>
          {artisan.story.map((paragraph) => (
            <p key={paragraph} className="mt-4 leading-relaxed text-cocoa">
              {paragraph}
            </p>
          ))}
          <Link to="/contact" className="btn btn-outline mt-6">
            Ask About a Custom Piece
          </Link>
        </div>
      </section>

      {theirProducts.length > 0 && (
        <section className="container-page pb-14">
          <RowTitle title={`Crafts by ${artisan.name.split(' ')[0]}`} />
          <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {theirProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

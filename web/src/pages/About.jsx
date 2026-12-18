import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Benefits from '../components/Benefits';
import { GoldUnderline } from '../components/Decor';
import SectionTitle from '../components/SectionTitle';
import { useShop } from '../context/ShopContext';
import { peoples } from '../data/content';

export default function About() {
  const { categories } = useShop();

  return (
    <>
      <section className="relative h-[420px] overflow-hidden">
        <img src="/photos/hero-assembly.jpg" alt="" className="h-full w-full object-cover object-[30%_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/55 to-transparent" />
        <div className="container-page absolute inset-0 flex flex-col justify-center">
          <p className="font-script text-3xl text-gold">About Sarawak</p>
          <h1 className="mt-2 max-w-xl text-4xl font-bold text-cream sm:text-5xl">The Land of the Hornbills</h1>
          <GoldUnderline className="mt-3 h-4 w-56" />
          <p className="mt-4 max-w-lg text-cream/90">
            Sarawak, on the island of Borneo, is home to dozens of ethnic communities, each with its own language,
            traditions and crafts.
          </p>
        </div>
      </section>

      <section className="container-page grid items-center gap-10 py-16 md:grid-cols-2">
        <div>
          <SectionTitle kicker="Our heritage" title="Why Sarawak Craft Exists" />
          <div className="-mt-4 space-y-4 leading-relaxed text-cocoa">
            <p>
              Many of Sarawak's crafts are made in longhouses and small villages far from the big towns. Makers often
              depend on a few tourist markets, and young people are moving away from traditional work.
            </p>
            <p>
              Sarawak Craft brings these makers online. We work with artisans directly, share their stories, and pay
              fairly for every piece, so that weaving, beading and carving remain a living way to earn a living.
            </p>
          </div>
        </div>
        <img
          src="/photos/weavers.jpg"
          alt="Weavers at work on the floor of a longhouse"
          className="card w-full object-cover"
        />
      </section>

      <section id="crafts" className="bg-lattice scroll-mt-40 border-y border-beige bg-ivory py-16">
        <div className="container-page">
          <SectionTitle
            kicker="Craft traditions"
            title="What Our Artisans Make"
            text="From the Iban weaving of pua kumbu to Orang Ulu beadwork and Kuching pottery."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.slug}
                to={`/shop?category=${category.slug}`}
                className="card group flex items-center gap-4 p-4 transition hover:-translate-y-1"
              >
                <img src={category.image} alt="" className="h-16 w-16 rounded-full object-cover" />
                <div>
                  <h3 className="font-sans text-sm font-semibold text-ink group-hover:text-maroon">{category.name}</h3>
                  <p className="mt-1 text-xs text-muted">{category.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="peoples" className="container-page scroll-mt-40 py-16">
        <SectionTitle
          kicker="Peoples of Sarawak"
          title="Many Communities, One Heritage"
          text="A few of the communities whose traditions inspire the crafts in our shop."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {peoples.map((people) => (
            <div key={people.name} className="card border-t-4 border-t-gold p-6">
              <h3 className="text-xl font-bold text-maroon">{people.name}</h3>
              <p className="mt-2 text-sm text-cocoa">{people.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-beige bg-beige/60 py-14">
        <div className="container-page">
          <Benefits />
          <div className="mt-10 text-center">
            <Link to="/blog" className="btn btn-primary">
              Read Heritage Stories <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

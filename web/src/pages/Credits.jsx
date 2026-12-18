import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { photoCredits } from '../data/photoCredits';

export default function Credits() {
  return (
    <>
      <PageHeader
        title="Photo Credits"
        text="Every photograph on this site comes from Wikimedia Commons and is used under its licence. The pieces shown are heritage objects used as sample content."
        crumbs={[{ label: 'Photo Credits' }]}
      />
      <section className="container-page max-w-4xl py-12">
        <ul className="divide-y divide-beige">
          {photoCredits.map((photo) => (
            <li key={photo.file} className="flex items-center gap-4 py-4">
              <img src={photo.file} alt="" loading="lazy" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 text-sm">
                <a href={photo.source} target="_blank" rel="noreferrer" className="font-medium text-maroon hover:underline">
                  {photo.title}
                </a>
                <p className="text-muted">
                  {photo.author} · {photo.license}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center text-sm text-muted">
          Want your own photos here? <Link to="/contact" className="font-medium text-maroon hover:underline">Contact us</Link>.
        </p>
      </section>
    </>
  );
}

import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="container-page py-24 text-center">
      <p className="font-script text-4xl text-bronze">Oh no!</p>
      <h1 className="mt-2 text-4xl font-bold text-maroon">Page not found</h1>
      <p className="mt-3 text-muted">The page you are looking for may have moved or no longer exists.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
        <Link to="/shop" className="btn btn-outline">
          Browse the Shop
        </Link>
      </div>
    </section>
  );
}

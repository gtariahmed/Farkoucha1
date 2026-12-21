import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import { IconArrow } from '../components/Icons';

const CATS = [
  { slug: 'tshirts', label: 'T-SHIRTS', type: 'tshirt', design: 'graphic', color: '#ececee' },
  { slug: 'hoodies', label: 'HOODIES', type: 'hoodie', design: 'logo', color: '#111113' },
  { slug: 'sweatshirts', label: 'SWEATSHIRTS', type: 'sweat', design: 'logo', color: '#8c8f95' },
  { slug: 'casquettes', label: 'CASQUETTES', type: 'cap', design: 'logo', color: '#111113' },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative flex min-h-[520px] items-center overflow-hidden bg-[radial-gradient(ellipse_at_75%_40%,#2a2b2f_0%,#121315_45%,#060607_100%)] md:min-h-[620px]">
        <div className="absolute inset-y-0 -right-[10%] flex w-[80%] items-center justify-center opacity-50 md:right-[4%] md:w-[52%] md:opacity-95">
          <ProductImage type="hoodie" color="#1a1b1e" design="logo" bg="none" className="h-[92%] w-auto animate-float drop-shadow-[0_30px_40px_rgba(0,0,0,.6)]" />
        </div>
        <div className="absolute inset-0 z-[1] bg-gradient-to-r from-[#050506] via-[#050506]/60 to-transparent md:via-transparent md:from-[28%]" />
        <div className="container-site relative z-[2]">
          <div className="mb-7 text-[10.5px] uppercase tracking-[.2em] text-soft">Streetwear premium</div>
          <h1 className="mb-5 text-[clamp(44px,7vw,78px)] font-light uppercase leading-[1.02] tracking-[.01em]">More<br />than just<br />clothes.</h1>
          <p className="mb-7 text-soft">Une identité. Un style. FARKOUCHA.</p>
          <Link to="/boutique" className="btn btn-light">Découvrir la collection <IconArrow size={14} /></Link>
        </div>
        <div className="absolute bottom-7 left-4 z-[2] hidden flex-col gap-2.5 text-[9.5px] tracking-[.18em] text-soft sm:flex md:left-7">
          <span>SCROLL</span>
          <div className="relative h-7 w-[18px] rounded-[10px] border border-soft after:absolute after:left-1/2 after:top-1.5 after:h-[5px] after:w-0.5 after:animate-wheel after:bg-white" />
        </div>
      </section>

      {/* Catégories */}
      <section className="bg-white pb-12 pt-10 text-ink">
        <div className="container-site">
          <div className="mb-5 flex items-center justify-between text-[11.5px] uppercase tracking-[.1em]">
            <span>Nos catégories</span>
            <Link to="/boutique" className="text-[11px] normal-case tracking-normal text-zinc-600 hover:text-ink">Voir tout →</Link>
          </div>
          <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
            {CATS.map((c) => (
              <Link key={c.slug} to={`/boutique?category=${c.slug}`} className="group block">
                <div className="aspect-[3/4] overflow-hidden rounded-sm">
                  <ProductImage type={c.type} design={c.design} color={c.color} bg="gray" alt={c.label} className="h-full w-full transition duration-500 group-hover:scale-[1.06]" />
                </div>
                <h3 className="mt-2.5 text-[11.5px] font-medium tracking-[.05em]">{c.label}</h3>
                <span className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-zinc-600 transition-all group-hover:gap-2.5">Découvrir <IconArrow size={12} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Bandeau marque */}
      <section className="bg-gradient-to-br from-[#0b0b0c] via-[#1b1c1f] to-[#0b0b0c] py-24">
        <div className="container-site">
          <p className="mb-5 max-w-[440px] text-[clamp(20px,3vw,28px)] font-light uppercase leading-snug">FARKOUCHA<br />est plus qu'une marque,<br />c'est un état d'esprit.</p>
          <Link to="/a-propos" className="inline-flex items-center gap-2 text-xs hover:gap-3 transition-all">Notre histoire <IconArrow size={13} /></Link>
        </div>
      </section>
    </>
  );
}

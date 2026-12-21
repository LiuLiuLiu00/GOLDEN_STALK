import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@client/src/context/CartContext';
import ConciergeWidget from '@client/src/components/concierge/ConciergeWidget';
import AnalyticsTracker from '@client/src/components/analytics/AnalyticsTracker';
import SourceSurveyPrompt from '@client/src/components/analytics/SourceSurveyPrompt';
import { CONTACT_EMAIL } from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

const navItems = [
  { to: '/shop', label: 'Shop' },
  { to: '/heritage', label: 'The Craft' },
  { to: '/studio', label: 'Straw Studio' },
  { to: '/contact', label: 'Contact' },
];

const Layout: React.FC = () => {
  const { itemCount } = useCart();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="bg-gallery px-4 py-2.5 text-center text-[11px] uppercase tracking-[0.18em] text-gallery-foreground/85">
        Complimentary worldwide shipping over $500 · Certificate of authenticity included
      </div>

      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Link to="/" className="group flex items-center gap-3" aria-label="Golden Stalk home">
            <span className="flex h-8 w-7 items-end justify-center gap-[3px]" aria-hidden="true">
              <span className="h-5 w-[2px] rounded-full bg-wheat-deep transition-transform group-hover:-translate-y-0.5" />
              <span className="h-8 w-[2px] rounded-full bg-wheat" />
              <span className="h-6 w-[2px] rounded-full bg-wheat-deep transition-transform group-hover:translate-y-0.5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-[20px] font-medium tracking-[0.06em] text-foreground">
                GOLDEN STALK
              </span>
              <span className="mt-1 text-[10px] uppercase tracking-[0.26em] text-muted-foreground">
                Wheat-Straw Atelier
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative py-1 text-[13px] font-medium tracking-[0.04em] transition-colors after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-wheat-deep after:transition-all after:duration-300 ${
                    isActive
                      ? 'text-primary after:w-full'
                      : 'text-foreground/75 after:w-0 hover:text-primary hover:after:w-full'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/cart"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-all hover:border-primary/50 hover:bg-accent"
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="size-4" />
              <span>Bag</span>
              <span className="tnum flex h-5 min-w-5 items-center justify-center rounded-full bg-gallery px-1 text-[11px] text-gallery-foreground">
                {itemCount}
              </span>
            </Link>
          </div>
        </div>

        <nav
          className="flex items-center gap-6 overflow-x-auto border-t border-border/60 px-5 py-2.5 md:hidden"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap text-[13px] font-medium ${
                  isActive ? 'text-primary' : 'text-foreground/70'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-gallery text-gallery-foreground">
        <div className="straw-rule" />
        <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] lg:px-12 lg:py-16">
          <div className="space-y-4">
            <p className="font-display text-3xl font-medium tracking-[0.04em] text-gallery-foreground">
              GOLDEN STALK
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-gallery-foreground/65">
              Handcrafted wheat-straw paintings from Kaifeng, Henan. An intangible cultural
              heritage, reimagined for contemporary walls.
            </p>
          </div>
          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[0.22em] text-wheat">Explore</p>
            <ul className="space-y-2.5 text-sm text-gallery-foreground/70">
              <li><Link className="transition-colors hover:text-wheat" to="/shop">The Collection</Link></li>
              <li><Link className="transition-colors hover:text-wheat" to="/heritage">The Craft</Link></li>
              <li><Link className="transition-colors hover:text-wheat" to="/studio">Straw Studio</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[0.22em] text-wheat">Collector Care</p>
            <ul className="space-y-2.5 text-sm text-gallery-foreground/70">
              <li><Link className="transition-colors hover:text-wheat" to="/cart">Shopping Bag</Link></li>
              <li><Link className="transition-colors hover:text-wheat" to="/contact">Contact & Enquiry</Link></li>
              <li><Link className="transition-colors hover:text-wheat" to="/heritage#care">Care & Hanging</Link></li>
              <li><Link className="transition-colors hover:text-wheat" to="/admin/login">Atelier Login</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[0.22em] text-wheat">Atelier</p>
            <p className="text-sm leading-relaxed text-gallery-foreground/70">
              Kaifeng, Henan, China
              <br />
              <UniversalLink
                to={`mailto:${CONTACT_EMAIL}`}
                className="font-medium text-wheat underline decoration-wheat/40 underline-offset-4 transition-colors hover:text-gallery-foreground"
              >
                {CONTACT_EMAIL}
              </UniversalLink>
              <br />
              Mon–Fri · 9:00–18:00 CST
            </p>
          </div>
        </div>
        <div className="border-t border-gallery-foreground/10">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-2 px-5 py-5 text-xs text-gallery-foreground/45 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
            <p>© 2026 Golden Stalk Atelier. Handcrafted in Kaifeng, Henan.</p>
            <p>Mai Gan Hua · Chinese Intangible Cultural Heritage</p>
          </div>
        </div>
      </footer>
      <AnalyticsTracker />
      <SourceSurveyPrompt />
      <ConciergeWidget />
    </div>
  );
};

export default Layout;

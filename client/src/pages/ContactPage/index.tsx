import React from 'react';
import ContactDetails from './components/ContactDetails';
import ContactForm from './components/ContactForm';

const ContactPage: React.FC = () => {
  return (
    <div className="bg-background">
      <section className="relative overflow-hidden bg-gallery text-gallery-foreground">
        <div className="gallery-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-[1280px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.26em] text-wheat">
            <span className="h-px w-8 bg-wheat" aria-hidden="true" />
            Contact &amp; Enquiries
          </p>
          <h1 className="font-display mt-5 max-w-3xl text-[clamp(2.75rem,7vw,5.5rem)] font-medium leading-[0.95] tracking-[-0.03em] text-gallery-foreground">
            Write to the atelier.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-gallery-foreground/70">
            Ask about a work in the collection, discuss a bespoke commission, check on an order,
            or write to us as press. Tell us what you have in mind and a member of the studio
            will write back.
          </p>
        </div>
        <div className="straw-rule relative" />
      </section>

      <section className="mx-auto w-full max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
          <ContactDetails />
          <ContactForm />
        </div>
      </section>
    </div>
  );
};

export default ContactPage;

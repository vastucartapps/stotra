import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { PURPOSES, getPurposeBySlug } from "@/data/purposes";
import { getStotrasByPurpose } from "@/lib/stotras";
import { StotraCard } from "@/components/stotra/StotraCard";
import { StotraFAQ } from "@/components/stotra/StotraFAQ";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { buildTaxonomyPageGraph, buildFaqPageSchema } from "@/lib/schema";
import type { SchemaFAQItem } from "@/lib/schema";
import { APP_URL, siteOpenGraph, siteTwitter } from "@/lib/seo-meta";

export function generateStaticParams() {
  return PURPOSES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const purpose = getPurposeBySlug(slug);
  if (!purpose) return {};
  const title = `${purpose.name} Stotras — Sanskrit, Hindi, PDF`;
  const description = `Find the most powerful Hindu stotras and prayers for ${purpose.name.toLowerCase()} in Sanskrit with Hindi meaning and PDF download.`;
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: `/purpose/${slug}`,
    },
    openGraph: siteOpenGraph({
      path: `/purpose/${slug}`,
      title,
      description,
      type: "website",
      imageAlt: `Stotras for ${purpose.name} - Stotra by VastuCart`,
    }),
    twitter: siteTwitter({
      path: `/purpose/${slug}`,
      title,
      description,
    }),
  };
}

export default async function PurposePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const purpose = getPurposeBySlug(slug);
  if (!purpose) notFound();
  const stotras = getStotrasByPurpose(purpose.id);

  const pageGraph = buildTaxonomyPageGraph({
    kind: "purpose",
    slug,
    name: `Stotras for ${purpose.name}`,
    description: `Hindu stotras and prayers for ${purpose.name.toLowerCase()} (${purpose.nameHi}).`,
    stotras,
    hubName: "Purpose",
  });
  const faqs: SchemaFAQItem[] = [
    {
      question: `Which stotras help with ${purpose.name.toLowerCase()}?`,
      answer: `We have ${stotras.length} stotras traditionally recited for ${purpose.name.toLowerCase()} (${purpose.nameHi}). These include prayers to various deities invoked in this context.`,
    },
    {
      question: `How to recite stotras for ${purpose.name.toLowerCase()}?`,
      answer: `For best results, recite stotras for ${purpose.name.toLowerCase()} with devotion and concentration, preferably during early morning or evening hours. Each stotra on our site includes the Devanagari text, transliteration for correct pronunciation, and Hindi meaning to help you understand the prayer.`,
    },
    {
      question: `How many stotras are available for ${purpose.name.toLowerCase()}?`,
      answer: `Our collection currently includes ${stotras.length} stotras for ${purpose.name.toLowerCase()} (${purpose.nameHi}). Each stotra is available with full Devanagari text, transliteration, Hindi meaning, and free PDF download.`,
    },
  ];
  const faqSchema = buildFaqPageSchema(faqs, `${APP_URL}/purpose/${slug}`);

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8">
      {pageGraph && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(pageGraph) }}
        />
      )}
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      <nav className="flex items-center gap-2 text-xs text-text-muted mb-8">
        <Link href="/" className="hover:text-brand transition-colors">Home</Link>
        <span>/</span>
        <Link href="/purpose" className="hover:text-brand transition-colors">Purpose</Link>
        <span>/</span>
        <span className="text-text">{purpose.name}</span>
      </nav>
      <div className="flex items-center gap-4 mb-8">
        <CategoryIcon type="purpose" id={purpose.id} size="xl" className="rounded-2xl bg-brand/10" />
        <div>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-brand">{purpose.name}</h1>
          <p className="devanagari-heading text-lg text-text-muted">{purpose.nameHi}</p>
        </div>
      </div>
      {(() => {
        // Cap rich cards at FEATURED; emit remainder as compact text index.
        // /purpose/devotion was 5MB before this. /purpose/protection 2.8MB.
        const FEATURED = 30;
        const featured = stotras.slice(0, FEATURED);
        const rest = stotras.slice(FEATURED);
        if (stotras.length === 0) {
          return (
            <div className="text-center py-16 bg-white rounded-xl border border-border-light">
              <p className="text-text-muted">No stotras for {purpose.name} yet.</p>
            </div>
          );
        }
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featured.map((s) => <StotraCard key={s.slug} stotra={s} level={2} />)}
            </div>
            {rest.length > 0 && (
              <section className="mt-12">
                <h2 className="font-serif text-xl font-semibold text-brand mb-3">
                  More {purpose.name} Stotras
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1 text-sm">
                  {rest.map((s) => (
                    <li key={s.slug} className="border-b border-border-light/60 py-1.5">
                      <Link
                        href={`/stotra/${s.slug}`}
                        className="block text-text hover:text-brand transition-colors"
                      >
                        <span>{s.titleEn}</span>
                        <span className="devanagari-heading text-xs text-text-muted ml-2">
                          {s.title}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        );
      })()}

      {/* Visible FAQ — makes the FAQPage schema valid + AI-citable. */}
      <div className="mt-8">
        <StotraFAQ faqs={faqs} stotraTitle={purpose.name} />
      </div>
    </div>
  );
}

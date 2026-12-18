import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { buildTaxonomyPageGraph, buildFaqPageSchema } from "@/lib/schema";
import type { SchemaFAQItem } from "@/lib/schema";
import { DAYS, getDayBySlug } from "@/data/days";
import { getDeityById } from "@/data/deities";
import { getStotrasByDay } from "@/lib/stotras";
import { StotraCard } from "@/components/stotra/StotraCard";
import { StotraFAQ } from "@/components/stotra/StotraFAQ";
import { APP_URL, siteOpenGraph, siteTwitter } from "@/lib/seo-meta";

export function generateStaticParams() {
  return DAYS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const day = getDayBySlug(slug);
  if (!day) return {};
  const deityNames = day.deities.map((id) => getDeityById(id)?.name).filter(Boolean).join(", ");
  const title = `${day.name} (${day.nameHi}) Stotras`;
  const description = `Stotras to recite on ${day.name} (${day.nameHi}). Sacred to ${deityNames}. Read with transliteration and meaning.`;
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: `/day/${slug}`,
    },
    openGraph: siteOpenGraph({
      path: `/day/${slug}`,
      title,
      description,
      type: "website",
      imageAlt: `${day.name} Stotras - Stotra by VastuCart`,
    }),
    twitter: siteTwitter({
      path: `/day/${slug}`,
      title,
      description,
    }),
  };
}

export default async function DayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const day = getDayBySlug(slug);
  if (!day) notFound();

  const stotras = getStotrasByDay(day.id);
  const deityNames = day.deities.map((id) => getDeityById(id)?.name).filter(Boolean);

  const pageGraph = buildTaxonomyPageGraph({
    kind: "day",
    slug,
    name: `${day.name} Stotras`,
    description: `Stotras recommended for recitation on ${day.name} (${day.nameHi}).`,
    stotras,
    hubName: "Days",
  });
  const faqs: SchemaFAQItem[] = [
    {
      question: `Which deity stotras should be recited on ${day.name}?`,
      answer: `${day.name} (${day.nameHi}) is sacred to ${deityNames.join(", ")}. It is recommended to recite stotras, chalisa, and hymns dedicated to ${deityNames.length > 1 ? "these deities" : "this deity"} on ${day.name} for maximum spiritual benefit.`,
    },
    {
      question: `What is the significance of ${day.name} in Hindu tradition?`,
      answer: `In Hindu tradition, ${day.name} (${day.nameHi}) is dedicated to ${deityNames.join(" and ")}. Devotees observe fasts, perform pujas, and recite specific stotras on this day to seek blessings. We have ${stotras.length} stotras recommended for ${day.name}.`,
    },
    {
      question: `How many stotras are recommended for ${day.name}?`,
      answer: `We currently have ${stotras.length} stotras recommended for ${day.name} (${day.nameHi}) in our collection. These include prayers dedicated to ${deityNames.join(", ")}, available with Devanagari text, transliteration, and Hindi meaning.`,
    },
  ];
  const faqSchema = buildFaqPageSchema(faqs, `${APP_URL}/day/${slug}`);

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
        <Link href="/day" className="hover:text-brand transition-colors">Days</Link>
        <span>/</span>
        <span className="text-text">{day.name}</span>
      </nav>

      <div className="mb-10">
        <div className="flex items-center gap-4 mb-4">
          <CategoryIcon type="day" id={day.id} size="xl" className="rounded-2xl bg-brand/10" />
          <div>
            <h1 className="font-serif text-3xl md:text-4xl font-bold text-brand">
              {day.name} Stotras
            </h1>
            <p className="devanagari-heading text-lg text-text-muted">
              {day.nameHi} के स्तोत्र
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {day.deities.map((deityId) => {
            const deity = getDeityById(deityId);
            return deity ? (
              <Link
                key={deityId}
                href={`/deity/${deity.slug}`}
                className="text-xs font-medium px-3 py-1.5 rounded-full text-white hover:opacity-90 transition-opacity"
                style={{ backgroundColor: deity.color }}
              >
                {deity.name} ({deity.nameHi})
              </Link>
            ) : null;
          })}
        </div>
      </div>

      {(() => {
        // Day pages had ~1.2MB avg pre-fix because each day lists 150+ stotras.
        // Cap rich cards at 30; remainder as compact text index.
        const FEATURED = 30;
        const featured = stotras.slice(0, FEATURED);
        const rest = stotras.slice(FEATURED);
        if (stotras.length === 0) {
          return (
            <div className="text-center py-16 bg-white rounded-xl border border-border-light">
              <p className="text-text-muted">No stotras for {day.name} yet.</p>
            </div>
          );
        }
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featured.map((stotra) => (
                <StotraCard key={stotra.slug} stotra={stotra} level={2} />
              ))}
            </div>
            {rest.length > 0 && (
              <section className="mt-12">
                <h2 className="font-serif text-xl font-semibold text-brand mb-3">
                  More {day.name} Stotras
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
        <StotraFAQ faqs={faqs} stotraTitle={day.name} />
      </div>
    </div>
  );
}

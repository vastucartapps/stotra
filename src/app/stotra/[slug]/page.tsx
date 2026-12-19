import { buildStotraTitle, buildStotraDescription } from "@/lib/stotra-meta";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getAllStotras, getStotraBySlug, getRelatedStotras, getCompanionStotras } from "@/lib/stotras";
import { buildStotraPageGraph, buildFaqPageSchema } from "@/lib/schema";
import { getDeityById } from "@/data/deities";
import { getDayById } from "@/data/days";
import { LeftSidebar } from "@/components/layout/LeftSidebar";
import { Sidebar } from "@/components/layout/Sidebar";
import { StotraContent } from "@/components/stotra/StotraContent";
import { StotraFAQ } from "@/components/stotra/StotraFAQ";
import { NetworkRelated } from "@/components/stotra/NetworkRelated";
import type { Stotra, Deity, FAQItem } from "@/types";
import { APP_URL, siteOpenGraph, siteTwitter } from "@/lib/seo-meta";

function generateStotraFAQs(stotra: Stotra, deity: Deity | undefined): FAQItem[] {
  const faqs: FAQItem[] = [];

  // FAQ 1: What is this stotra?
  const deityInfo = deity
    ? ` It is dedicated to ${deity.name} (${deity.nameHi}), ${deity.description.toLowerCase()}`
    : "";
  faqs.push({
    question: `What is ${stotra.titleEn}?`,
    answer: `${stotra.seoDescription}${deityInfo} This sacred hymn contains ${stotra.verseCount} verses and is sourced from ${stotra.source}.`,
  });

  // FAQ 2: Benefits
  if (stotra.benefits.length > 0) {
    const benefitsList = stotra.benefits
      .slice(0, 4)
      .map((b) => b.replace(/\.$/, ""))
      .join("; ");
    faqs.push({
      question: `What are the benefits of reciting ${stotra.titleEn}?`,
      // Direct, citation-ready answer (no templated filler) — answer engines
      // lift the concrete benefit list, not boilerplate praise.
      answer: `Key benefits of reciting ${stotra.titleEn} (${stotra.title}) include: ${benefitsList}. Recite with devotion for the fullest effect.`,
    });
  }

  // FAQ 3: When to recite
  if (stotra.days.length > 0) {
    const dayNames = stotra.days
      .map((dayId) => {
        const day = getDayById(dayId);
        return day ? `${day.name} (${day.nameHi})` : dayId;
      })
      .join(", ");
    const deityDayNote = deity
      ? ` These days are traditionally associated with ${deity.name} worship in Hindu tradition.`
      : "";
    faqs.push({
      question: `When should I recite ${stotra.titleEn}?`,
      answer: `${stotra.titleEn} is especially auspicious to recite on ${dayNames}.${deityDayNote} However, this stotra can be recited on any day for spiritual benefit. Early morning (Brahma Muhurta) or during evening prayers (Sandhya) are considered the most effective times.`,
    });
  }

  // FAQ 4: Viniyog (only if exists)
  if (stotra.viniyog) {
    const v = stotra.viniyog;
    const viniyogParts: string[] = [];
    if (v.rishi) viniyogParts.push(`the Rishi (seer) is ${v.rishi}`);
    if (v.chhand) viniyogParts.push(`the Chhand (metre) is ${v.chhand}`);
    if (v.devata) viniyogParts.push(`the Devata (deity) is ${v.devata}`);
    if (v.beej) viniyogParts.push(`the Beej (seed mantra) is "${v.beej}"`);
    if (v.shakti) viniyogParts.push(`the Shakti (power) is ${v.shakti}`);
    if (v.kilak) viniyogParts.push(`the Kilak (key) is ${v.kilak}`);
    faqs.push({
      question: `What is the viniyog of ${stotra.titleEn}?`,
      answer: `The viniyog (formal invocation) of ${stotra.titleEn} identifies the spiritual lineage and structure of the hymn. In this stotra, ${viniyogParts.join(", ")}. The viniyog is traditionally recited before the main stotra to establish the proper spiritual connection and maximize its efficacy.`,
    });
  }

  // FAQ 5: Reading time
  faqs.push({
    question: `How long does it take to recite ${stotra.titleEn}?`,
    answer: `${stotra.titleEn} (${stotra.title}) contains ${stotra.verseCount} verses and takes approximately ${stotra.readingTimeMinutes} minutes to recite at a normal pace. For beginners, it may take slightly longer. You can also download the PDF version for offline reading and practice.`,
  });

  // FAQs 6+: SEO-enrichment FAQs harvested from People Also Ask (per-stotra SERP research)
  if (stotra.seoFaqs && stotra.seoFaqs.length > 0) {
    faqs.push(...stotra.seoFaqs);
  }

  return faqs;
}

export async function generateStaticParams() {
  const stotras = getAllStotras();
  return stotras.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const stotra = getStotraBySlug(slug);
  if (!stotra) return {};

  const deity = getDeityById(stotra.deity);

  // Title and description: src/lib/stotra-meta.ts (curated copy, optional per-stotra overrides).
  const title = buildStotraTitle(stotra);
  const metaDescription = buildStotraDescription(stotra);

  return {
    title: { absolute: title },
    description: metaDescription,
    alternates: {
      canonical: `/stotra/${stotra.slug}`,
    },
    openGraph: siteOpenGraph({
      path: `/stotra/${stotra.slug}`,
      title,
      description: metaDescription,
      type: "article",
      imageAlt: `${stotra.titleEn} - Stotra by VastuCart`,
    }),
    twitter: siteTwitter({
      path: `/stotra/${stotra.slug}`,
      title,
      description: metaDescription,
    }),
    keywords: [
      stotra.titleEn.toLowerCase(),
      stotra.title,
      deity?.name || "",
      deity?.nameHi || "",
      "stotra",
      "prayer",
      "hymn",
      "hindu",
      ...stotra.purposes,
    ],
  };
}

export default async function StotraPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const stotra = getStotraBySlug(slug);
  if (!stotra) notFound();

  const deity = getDeityById(stotra.deity);
  const relatedStotras = getRelatedStotras(stotra, 12);
  const companionStotras = getCompanionStotras(stotra.slug);
  const stotraFAQs = generateStotraFAQs(stotra, deity);

  const pageGraph = buildStotraPageGraph(stotra, deity || null);
  const faqSchema = buildFaqPageSchema(
    stotraFAQs,
    `${APP_URL}/stotra/${stotra.slug}`
  );

  return (
    <>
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

      {/* Breadcrumb */}
      <div className="bg-cream-dark/50 border-b border-border-light">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-xs text-text-muted">
            <Link href="/" className="hover:text-brand transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link
              href={`/deity/${deity?.slug || stotra.deity}`}
              className="hover:text-brand transition-colors"
            >
              {deity?.name || stotra.deity}
            </Link>
            <span>/</span>
            <span className="text-text">{stotra.titleEn}</span>
          </nav>
        </div>
      </div>

      {/* 3-Column Layout */}
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Sidebar - Hidden on mobile, shown on lg */}
          <div className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-28">
              <LeftSidebar />
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <StotraContent stotra={stotra} deity={deity || null} companionStotras={companionStotras} />
            {/* Prime slot: right before the FAQ. What shows here, and on which pages, is set in the ads console. */}
            <NetworkRelated placement="stotra-related" topic={deity?.slug || stotra.deity} context={`${stotra.titleEn} ${deity?.name || ""}`.trim()} />
            <StotraFAQ faqs={stotraFAQs} stotraTitle={stotra.titleEn} />
          </div>

          {/* Right Sidebar - Hidden on mobile, shown on lg */}
          <div className="hidden lg:block w-72 flex-shrink-0">
            <NetworkRelated placement="stotra-sidebar" compact topic={deity?.slug || stotra.deity} context={`${stotra.titleEn} ${deity?.name || ""}`.trim()} />
            <div className="sticky top-28">
              <Sidebar relatedStotras={relatedStotras} />
            </div>
          </div>
        </div>

        {/* Mobile: Related & Sidebar Content Below */}
        <div className="lg:hidden mt-8 space-y-8">
          {relatedStotras.length > 0 && (
            <div>
              <h3 className="font-serif text-xl font-semibold text-brand mb-4">
                Related Stotras
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {relatedStotras.map((rs) => (
                  <Link
                    key={rs.slug}
                    href={`/stotra/${rs.slug}`}
                    className="bg-white rounded-xl p-4 border border-border-light hover:border-gold/30 hover:shadow-card transition-all duration-200"
                  >
                    <p className="devanagari-heading text-sm text-brand">
                      {rs.title}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">
                      {rs.titleEn}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
          <Sidebar />
        </div>
      </div>
    </>
  );
}

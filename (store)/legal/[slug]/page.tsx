import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import legalDocuments from "@/lib/legal-documents.json";
import { notFound } from "next/navigation";

type LegalParagraph = { text: string; style: string };
type LegalDoc = { title: string; paragraphs: LegalParagraph[] };
const documents = legalDocuments as Record<string, LegalDoc>;

export function generateStaticParams() {
  return Object.keys(documents).map((slug) => ({ slug }));
}

export default async function LegalDocumentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = documents[slug];
  if (!doc) notFound();

  const firstSectionIndex = doc.paragraphs.findIndex((paragraph) => paragraph.style === "Heading 1");
  const coverParagraphs = firstSectionIndex < 0 ? [] : doc.paragraphs.slice(0, firstSectionIndex);
  const bodyParagraphs = firstSectionIndex < 0 ? doc.paragraphs : doc.paragraphs.slice(firstSectionIndex);

  return (
    <main>
      <SiteHeader />
      <article className="legal-page legal-document">
        <span className="eyebrow">ДОКУМЕНТ МАГАЗИНА</span>
        <h1>{doc.title}</h1>
        {coverParagraphs.length > 0 && (
          <header className="legal-document-cover">
            {coverParagraphs.map((paragraph, index) => {
              const isEdition = /редакци[яи] от/i.test(paragraph.text);
              const isFirst = index === 0;
              return (
                <p
                  key={`cover-${index}`}
                  className={[
                    "legal-document-cover-line",
                    isFirst ? "legal-document-cover-primary" : "",
                    isEdition ? "legal-document-edition" : "",
                  ].filter(Boolean).join(" ")}
                >
                  {paragraph.text}
                </p>
              );
            })}
          </header>
        )}
        <div className="legal-document-content">
          {bodyParagraphs.map((paragraph, index) => {
            if (paragraph.style === "Heading 1") {
              return <h2 key={index}>{paragraph.text}</h2>;
            }
            if (paragraph.style.startsWith("List ")) {
              return <p key={index} className="legal-document-list-item">{paragraph.text}</p>;
            }
            return <p key={index}>{paragraph.text}</p>;
          })}
        </div>
        <p className="legal-document-back"><Link href="/legal">← Ко всем документам</Link></p>
      </article>
    </main>
  );
}

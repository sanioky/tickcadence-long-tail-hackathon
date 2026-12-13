// Structured data (schema.org JSON-LD) for search engines. Invisible on the page.
// `<` is escaped so text from the data (headlines, titles) can never close the script tag.
export function JsonLd({ data }: { data: object | object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

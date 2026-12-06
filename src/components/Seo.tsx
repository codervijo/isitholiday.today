import { Head } from "vite-react-ssg";
import { withTrailingSlash } from "@/lib/utils";

interface SeoProps {
  title: string;
  description: string;
  path?: string;
  /** Absolute og:image URL (1200×630 JPEG); default is the site icon. */
  image?: string;
  imageAlt?: string;
  jsonLd?: Record<string, unknown>[];
  noindex?: boolean;
}

const SITE = "https://isitholiday.today";

export default function Seo({ title, description, path = "/", image, imageAlt, jsonLd, noindex = false }: SeoProps) {
  const url = `${SITE}${withTrailingSlash(path)}`;
  const ogImage = image ?? `${SITE}/favicon.svg`;
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={noindex ? "noindex,follow" : "index,follow"} />
      <link rel="canonical" href={url} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      {image && <meta property="og:image:width" content="1200" />}
      {image && <meta property="og:image:height" content="630" />}
      {image && imageAlt && <meta property="og:image:alt" content={imageAlt} />}
      <meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
      {image && <meta name="twitter:image" content={image} />}
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {jsonLd?.map((schema, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Head>
  );
}

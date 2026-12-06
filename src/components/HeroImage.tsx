import { IMAGE_H, IMAGE_W, type SiteImage } from "@/lib/imageData";

/** v3.J: a holiday page's image. AI-generated, CC BY 4.0 (see /about/#image-use). */
export default function HeroImage({ image }: { image: SiteImage }) {
  return (
    <figure className="mb-8">
      <img
        src={image.src}
        alt={image.alt}
        width={IMAGE_W}
        height={IMAGE_H}
        loading="eager"
        decoding="async"
        className="w-full h-auto rounded-xl border object-cover max-h-[420px]"
      />
      <figcaption className="mt-2 text-xs text-muted-foreground">
        {image.caption} AI-generated illustration.{" "}
        <a href="/about/#image-use" className="underline underline-offset-2">
          Free to reuse with credit
        </a>
        .
      </figcaption>
    </figure>
  );
}

import raw from "../images/holidays.csv?raw";
import { parseImageCsv, type SiteImage } from "@/lib/imageData";

/** v3.J: published site images (images/holidays.csv, publish=yes). */
export const IMAGES: SiteImage[] = parseImageCsv(raw);

export const imageFor = (page: string): SiteImage | undefined => IMAGES.find((i) => i.page === page);

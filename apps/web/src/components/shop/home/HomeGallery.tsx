import { BookGallery } from "@/components/shop/home/BookGallery/BookGallery";
import { assignTones } from "@/components/shop/home/gallery-tones/assign-tones";
import { loadGallery } from "@/components/shop/home/home-data/load-gallery";

export async function HomeGallery() {
  const picks = await loadGallery();
  const tones = assignTones(picks.map((p) => p.book.genre.slug));
  return picks.length > 0 ? (
    <BookGallery picks={picks.map((p, i) => ({ ...p, tone: tones[i]! }))} />
  ) : null;
}

import { BookGallery } from "@/components/shop/home/BookGallery";
import { assignTones } from "@/components/shop/home/gallery-tones";
import { loadGallery } from "@/components/shop/home/home-data";

export async function HomeGallery() {
  const picks = await loadGallery();
  const tones = assignTones(picks.map((p) => p.book.genre.slug));
  return picks.length > 0 ? (
    <BookGallery picks={picks.map((p, i) => ({ ...p, tone: tones[i]! }))} />
  ) : null;
}

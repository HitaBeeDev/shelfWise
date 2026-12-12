"use client";

import { RETURN_PHOTO_MAX_BYTES, RETURN_PHOTOS_MAX } from "@shelfwise/shared";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { photoToDataUrl } from "@/lib/image-data-url/photo-to-data-url";

interface ReturnPhotosProps {
  id: string;
  photos: string[];
  onChange: (photos: string[]) => void;
  onError: (message: string | null) => void;
}

/** Photos are shrunk in the browser before they're sent. */
export function ReturnPhotos({ id, photos, onChange, onError }: ReturnPhotosProps) {
  const t = useT();
  const localize = useLocalizeMessage();
  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    onError(null);
    try {
      const next = [...photos];
      for (const file of [...files].slice(0, RETURN_PHOTOS_MAX - photos.length)) {
        next.push(await photoToDataUrl(file, RETURN_PHOTO_MAX_BYTES));
      }
      onChange(next);
    } catch (e) {
      onError(e instanceof Error ? localize(e.message) : t("returnForm.photoFailed"));
    }
  };
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="font-serif text-xl">
        {t("returnForm.photos")}{" "}
        <span className="text-sm text-ink-muted">
          {t("returnForm.photosHint", { max: RETURN_PHOTOS_MAX })}
        </span>
      </label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={photos.length >= RETURN_PHOTOS_MAX}
        onChange={(e) => void addPhotos(e.target.files)}
        className="w-full min-w-0 text-sm"
      />
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {photos.map((p, i) => (
            <li key={i} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
              <img
                src={p}
                alt={t("returnForm.photo", { n: i + 1 })}
                className="size-20 rounded-sm object-cover"
              />
              <button
                type="button"
                aria-label={t("returnForm.removePhoto", { n: i + 1 })}
                onClick={() => onChange(photos.filter((_, j) => j !== i))}
                className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink text-xs text-paper"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

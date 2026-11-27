"use client";

import {
  DEFECT_CLAIM_DAYS,
  NO_SHIP_BACK,
  type Order,
  RETURN_PHOTO_MAX_BYTES,
  RETURN_PHOTOS_MAX,
  RETURN_REASONS,
  type ReturnReason,
  WITHDRAWAL_DAYS,
} from "@shelfwise/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { Button, buttonClasses } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { Link, useLocalizedRouter, useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { photoToDataUrl } from "@/lib/image-data-url";
import { orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

/**
 * ★ Return books or report a problem (CHECKLIST 25.9): which books and how many, why,
 * what happened, photos (shrunk in the browser), refund or replacement. The server
 * checks eligibility (14-day withdrawal, 30 days for defects, "didn't arrive" once
 * shipped) and says why when it can't take the return.
 */
export function ReturnForm({ number }: { number: string }) {
  const router = useLocalizedRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const id = useId();
  const t = useT();
  const localize = useLocalizeMessage();
  const order = useQuery({
    queryKey: orderKeys.detail(number),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number }, signal }),
  });
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason>("WITHDRAWAL");
  const [resolution, setResolution] = useState<"REFUND" | "REPLACEMENT">("REFUND");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (order.isPending) return <Skeleton className="h-96 w-full" />;
  if (order.isError) {
    return (
      <ErrorState
        error={order.error}
        title={t("returnForm.error")}
        onRetry={() => void order.refetch()}
      />
    );
  }
  const items: Order["items"] = order.data.items;
  const chosen = Object.entries(quantities).filter(([, q]) => q > 0);

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    setError(null);
    try {
      const next = [...photos];
      for (const file of [...files].slice(0, RETURN_PHOTOS_MAX - photos.length)) {
        next.push(await photoToDataUrl(file, RETURN_PHOTO_MAX_BYTES));
      }
      setPhotos(next);
    } catch (e) {
      setError(e instanceof Error ? localize(e.message) : t("returnForm.photoFailed"));
    }
  };

  const submit = async () => {
    if (chosen.length === 0) return setError(t("returnForm.pickBook"));
    setBusy(true);
    setError(null);
    try {
      const created = await endpoint("orders.returnCreate", {
        params: { number },
        body: {
          items: chosen.map(([itemId, quantity]) => ({ itemId, quantity })),
          reason,
          resolution,
          description: description || undefined,
          photos,
        },
      });
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(number) });
      toast({
        title: t("returnForm.accepted", { number: created.number }),
        description: t(created.needsLabel ? "returnForm.labelOnPage" : "returnForm.nothingBack"),
      });
      router.push(routes.accountOrder(number));
    } catch (e) {
      setError(e instanceof ApiError ? localize(e.message) : t("returnForm.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-8">
      <fieldset className="grid gap-3">
        <legend className="mb-2 font-serif text-xl">{t("returnForm.which")}</legend>
        {items.map((item) => (
          <label
            key={item.id}
            className="flex items-center justify-between gap-4 rounded-sm border border-line bg-surface p-3 text-sm"
          >
            <span>
              <span className="block font-medium">{item.title}</span>
              <span className="text-xs text-ink-muted">
                {t("returnForm.bought", {
                  format: t(`format.${item.format}.label`),
                  count: item.quantity,
                })}
              </span>
            </span>
            <select
              aria-label={t("returnForm.howMany", { title: item.title })}
              value={quantities[item.id] ?? 0}
              onChange={(e) => setQuantities({ ...quantities, [item.id]: Number(e.target.value) })}
              className="h-9 rounded-sm border border-line-strong bg-surface px-2"
            >
              {Array.from({ length: item.quantity + 1 }, (_, n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-2 font-serif text-xl">{t("returnForm.what")}</legend>
        {RETURN_REASONS.map((r) => (
          <label key={r} className="flex items-center gap-3 text-sm">
            <input
              type="radio"
              name={`${id}-reason`}
              checked={reason === r}
              onChange={() => setReason(r)}
              className="accent-accent"
            />
            {t(`returnReason.${r}`)}
          </label>
        ))}
        <p className="text-xs text-ink-muted">
          {t("returnForm.terms", { withdrawal: WITHDRAWAL_DAYS, defect: DEFECT_CLAIM_DAYS })}
          {NO_SHIP_BACK.includes(reason) && t("returnForm.noShipBack")}
        </p>
      </fieldset>

      <div className="grid gap-1.5">
        <label htmlFor={`${id}-desc`} className="font-serif text-xl">
          {t("returnForm.more")}{" "}
          <span className="text-sm text-ink-muted">{t("returnForm.optional")}</span>
        </label>
        <Textarea
          id={`${id}-desc`}
          rows={4}
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor={`${id}-photos`} className="font-serif text-xl">
          {t("returnForm.photos")}{" "}
          <span className="text-sm text-ink-muted">
            {t("returnForm.photosHint", { max: RETURN_PHOTOS_MAX })}
          </span>
        </label>
        <input
          id={`${id}-photos`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={photos.length >= RETURN_PHOTOS_MAX}
          onChange={(e) => void addPhotos(e.target.files)}
          className="text-sm"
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
                  onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                  className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink text-xs text-paper"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 font-serif text-xl">{t("returnForm.like")}</legend>
        {(
          [
            ["REFUND", t("returnForm.refund")],
            ["REPLACEMENT", t("returnForm.replacement")],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="flex items-center gap-3 text-sm">
            <input
              type="radio"
              name={`${id}-resolution`}
              checked={resolution === value}
              onChange={() => setResolution(value)}
              className="accent-accent"
            />
            {label}
          </label>
        ))}
      </fieldset>

      {error && (
        <p
          role="alert"
          className="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button size="lg" loading={busy} onClick={() => void submit()}>
          {t("returnForm.send")}
        </Button>
        <Link
          href={routes.accountOrder(number)}
          className={buttonClasses({ variant: "ghost", size: "lg" })}
        >
          {t("returnForm.back")}
        </Link>
      </div>
    </div>
  );
}

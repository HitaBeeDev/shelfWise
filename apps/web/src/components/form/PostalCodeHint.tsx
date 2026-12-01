"use client";

import { type Address, postalCodeLooksValid } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useFormContext, useFormState, useWatch } from "react-hook-form";

import { useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { placeHint } from "@/lib/places";
import { useDebounced } from "@/lib/use-debounced";

const chip =
  "rounded-full border border-line-strong bg-surface px-2.5 py-0.5 text-xs text-ink hover:border-ink focus-visible:outline-2 focus-visible:outline-ring";

/**
 * ★ Postal code ↔ city suggestions under an address (CHECKLIST 25.7), from
 * `GET /checkout/places` (OpenPLZ via our API, cached). One town and no city yet: it's
 * filled in. Several: they're offered. A city that doesn't belong to the code, an unknown
 * code, or a code with the wrong number of digits: a gentle hint. Never blocks anything;
 * no answer from the lookup means no hint.
 */
export function PostalCodeHint({ prefix }: { prefix?: string }) {
  const name = (field: keyof Address) => (prefix ? `${prefix}.${field}` : field);
  const { setValue, control, getFieldState } = useFormContext();
  // The field's own error says the same as the format hint ("Postal code needs 5 digits…").
  const formState = useFormState({ control, name: name("postalCode") });
  const postalCodeHasError = Boolean(getFieldState(name("postalCode"), formState).error);
  const [country = "DE", postalCode = "", city = ""] = useWatch({
    control,
    name: [name("country"), name("postalCode"), name("city")],
  }) as [Address["country"] | undefined, string | undefined, string | undefined];
  const code = useDebounced(postalCode.trim(), 300);
  const lookup = postalCodeLooksValid(country, code);
  const t = useT();
  const countryName = t(`country.${country}`);

  const { data } = useQuery({
    queryKey: ["places", country, code],
    queryFn: ({ signal }) =>
      endpoint("checkout.places", { query: { country, postalCode: code }, signal }),
    enabled: lookup,
    staleTime: Infinity,
    retry: false,
  });

  const hint = placeHint({
    country,
    postalCode: code === postalCode.trim() ? code : "",
    city,
    places: lookup ? data : undefined,
  });

  // One town and an empty city: fill it in, once per postal code (clearing it stays cleared).
  const cityField = name("city");
  const filledFor = useRef<string | null>(null);
  const fillCity = hint.kind === "fill" ? hint.city : null;
  useEffect(() => {
    const key = `${country}:${code}`;
    if (fillCity && filledFor.current !== key) {
      filledFor.current = key;
      setValue(cityField, fillCity, { shouldValidate: true, shouldDirty: true });
    }
  }, [fillCity, country, code, setValue, cityField]);

  const pick = (town: string) =>
    setValue(cityField, town, { shouldValidate: true, shouldDirty: true });

  if (hint.kind === "none" || hint.kind === "fill") return null;
  if (hint.kind === "format" && postalCodeHasError) return null;
  return (
    <div role="status" className="-mt-2 grid gap-1.5 text-sm text-ink-muted">
      {hint.kind === "format" && (
        <p>{t("postal.format", { country: countryName, digits: hint.digits })}</p>
      )}
      {hint.kind === "unknown" && <p>{t("postal.unknown", { code, country: countryName })}</p>}
      {(hint.kind === "choose" || hint.kind === "mismatch") && (
        <>
          <p>
            {hint.kind === "choose"
              ? t("postal.choose", { code })
              : hint.cities.length === 1
                ? t("postal.mismatchOne", { code, town: hint.cities[0]!, city: city.trim() })
                : t("postal.mismatchMany", { code, city: city.trim() })}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {hint.cities.map((town) => (
              <button key={town} type="button" className={chip} onClick={() => pick(town)}>
                {hint.kind === "mismatch" && hint.cities.length === 1
                  ? t("postal.use", { town })
                  : town}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import { createReviewInputSchema, REVIEW_BODY_MAX, REVIEW_BODY_MIN } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useUser } from "@/components/providers/auth/use-user";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/toast/use-toast";
import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { useZodForm } from "@/lib/forms/use-zod-form";
import { bookKeys } from "@/lib/query-keys/catalog-keys";
import { routes } from "@/lib/routes";

import { RatingInput } from "./RatingInput";

/**
 * "Verified purchase" is decided by the server from the user's orders, never by the form.
 */
export function ReviewForm({ slug, title }: { slug: string; title: string }) {
  const { user, status } = useUser();
  const pathname = useShopPathname();
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const rich = useRich();
  const form = useZodForm(createReviewInputSchema, {
    defaultValues: { rating: 0, body: "" },
  });

  if (status === "loading") return <Skeleton className="h-40 w-full" />;

  if (user?.demo) return <p className="text-sm text-ink-muted">{t("demoGuest.unavailable")}</p>;

  if (!user) {
    return (
      <p className="rounded-md border border-dashed border-line-strong p-5 text-sm text-ink-muted">
        {rich(
          "reviews.signIn",
          {
            link: (
              <Link
                href={routes.signIn(`${pathname}#reviews`)}
                className="font-medium text-accent underline-offset-4 hover:underline"
              />
            ),
            cite: <cite className="font-serif not-italic" />,
          },
          { title },
        )}
      </p>
    );
  }

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        await endpoint("books.createReview", { params: { slug }, body: values });
        await queryClient.invalidateQueries({ queryKey: bookKeys.reviews(slug) });
        form.reset();
        toast({ title: t("reviews.thanks"), variant: "success" });
      }}
      className="grid gap-4 rounded-md border border-line bg-surface p-5"
      aria-label={t("reviews.write")}
    >
      <h3 className="font-serif text-xl">{t("reviews.write")}</h3>
      <RatingInput name="rating" />
      <FormField
        name="body"
        label={t("reviews.yours")}
        hint={t("reviews.hint", { min: REVIEW_BODY_MIN, max: REVIEW_BODY_MAX })}
        required
      >
        {(field) => <Textarea rows={4} maxLength={REVIEW_BODY_MAX} {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton className="justify-self-start">{t("reviews.post")}</SubmitButton>
    </Form>
  );
}

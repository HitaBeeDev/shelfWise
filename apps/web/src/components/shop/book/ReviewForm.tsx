"use client";

import { createReviewInputSchema, REVIEW_BODY_MAX, REVIEW_BODY_MIN } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useUser } from "@/components/providers/AuthProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { useZodForm } from "@/lib/forms";
import { bookKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

import { RatingInput } from "./RatingInput";

/**
 * Write (or replace) a review. Signed-in only; the "verified purchase" badge is decided by
 * the server from the user's orders, never by the form.
 */
export function ReviewForm({ slug, title }: { slug: string; title: string }) {
  const { user, status } = useUser();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const toast = useToast();
  const form = useZodForm(createReviewInputSchema, {
    defaultValues: { rating: 0, body: "" },
  });

  if (status === "loading") return <Skeleton className="h-40 w-full" />;

  if (!user) {
    return (
      <p className="rounded-md border border-dashed border-line-strong p-5 text-sm text-ink-muted">
        <Link
          href={`${routes.signIn()}?next=${encodeURIComponent(`${pathname}#reviews`)}`}
          className="font-medium text-accent underline-offset-4 hover:underline"
        >
          Sign in
        </Link>{" "}
        to write a review of <cite className="font-serif not-italic">{title}</cite>.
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
        toast({ title: "Thanks for your review!", variant: "success" });
      }}
      className="grid gap-4 rounded-md border border-line bg-surface p-5"
      aria-label="Write a review"
    >
      <h3 className="font-serif text-xl">Write a review</h3>
      <RatingInput name="rating" />
      <FormField
        name="body"
        label="Your review"
        hint={`${REVIEW_BODY_MIN}–${REVIEW_BODY_MAX} characters. What did you like? Who would you give it to?`}
        required
      >
        {(field) => <Textarea rows={4} maxLength={REVIEW_BODY_MAX} {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton className="justify-self-start">Post review</SubmitButton>
    </Form>
  );
}

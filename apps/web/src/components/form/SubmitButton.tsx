"use client";

import { useFormState } from "react-hook-form";

import { Button, type ButtonProps } from "@/components/ui/Button";

/** Disabled with a spinner while the form submits, so a double click can't send twice. */
export function SubmitButton({ children, ...props }: Omit<ButtonProps, "type" | "loading">) {
  const { isSubmitting } = useFormState();
  return (
    <Button type="submit" loading={isSubmitting} {...props}>
      {children}
    </Button>
  );
}

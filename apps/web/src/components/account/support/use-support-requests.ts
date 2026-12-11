"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";

export function useSupportRequests() {
  const { user } = useUser();
  return useQuery({
    queryKey: ["support", user?.id],
    queryFn: ({ signal }) => endpoint("support.list", { signal }),
    enabled: Boolean(user),
  });
}

import { z } from "zod";

import { authorPhotoSchema } from "./author";
import { slugSchema, timestampSchema } from "./common";

/**
 * Followers get one email per new edition. Accounts have verified emails, so following is
 * the consent; unfollowing withdraws it.
 */
export const FOLLOWED_AUTHORS_MAX = 200;

export const followStatusSchema = z.object({ following: z.boolean() });
export type FollowStatus = z.infer<typeof followStatusSchema>;

export const followedAuthorSchema = z.object({
  followedAt: timestampSchema,
  author: z.object({
    slug: slugSchema,
    name: z.string().min(1),
    photo: authorPhotoSchema.nullable(),
  }),
  bookCount: z.number().int().nonnegative(),
});
export type FollowedAuthor = z.infer<typeof followedAuthorSchema>;

/** Newest follow first. */
export const followedAuthorsSchema = z.object({ items: z.array(followedAuthorSchema) });
export type FollowedAuthors = z.infer<typeof followedAuthorsSchema>;

import { z } from "zod";

import { authorPhotoSchema } from "./author";
import { slugSchema, timestampSchema } from "./common";

/**
 * ★ Following authors (CHECKLIST 25.5): a signed-in reader follows an author and gets one
 * email per new edition of theirs that becomes available in the shop. The account's
 * email is verified, so following is the consent; unfollowing stops it.
 */
export const FOLLOWED_AUTHORS_MAX = 200;

/** `GET /authors/:slug/follow`. */
export const followStatusSchema = z.object({ following: z.boolean() });
export type FollowStatus = z.infer<typeof followStatusSchema>;

export const followedAuthorSchema = z.object({
  followedAt: timestampSchema,
  author: z.object({
    slug: slugSchema,
    name: z.string().min(1),
    photo: authorPhotoSchema.nullable(),
  }),
  /** Active editions in the shop credited to them. */
  bookCount: z.number().int().nonnegative(),
});
export type FollowedAuthor = z.infer<typeof followedAuthorSchema>;

/** `GET /account/following`, newest follow first. */
export const followedAuthorsSchema = z.object({ items: z.array(followedAuthorSchema) });
export type FollowedAuthors = z.infer<typeof followedAuthorsSchema>;

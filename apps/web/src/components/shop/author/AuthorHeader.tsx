import type { AuthorDetail } from "@shelfwise/shared";

import { AuthorPortrait } from "@/components/shop/author/AuthorPortrait";
import { FollowAuthorButton } from "@/components/shop/author/FollowAuthorButton";
import { ClampedText } from "@/components/shop/book/ClampedText";
import { T } from "@/i18n/client/T";

interface AuthorHeaderProps {
  author: Pick<AuthorDetail, "slug" | "name" | "photo" | "bio">;
  bookCount: number;
}

export function AuthorHeader({ author, bookCount }: AuthorHeaderProps) {
  return (
    <header className="flex max-w-3xl flex-col gap-6 sm:flex-row sm:items-start">
      {author.photo && <AuthorPortrait name={author.name} photo={author.photo} />}
      <div className="grid min-w-0 gap-3">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
          <T k="authorPage.eyebrow" />
        </p>
        <h1 className="font-serif text-5xl tracking-tight text-balance">{author.name}</h1>
        {/* Short at first, so the books come soon. */}
        {author.bio && (
          <ClampedText
            text={author.bio}
            className="max-w-prose text-lg text-pretty text-ink-muted"
          />
        )}
        <p className="text-sm text-ink-muted">
          <T
            k={bookCount === 1 ? "authorPage.count.one" : "authorPage.count.other"}
            vars={{ count: bookCount }}
          />
        </p>
        <FollowAuthorButton slug={author.slug} name={author.name} />
      </div>
    </header>
  );
}

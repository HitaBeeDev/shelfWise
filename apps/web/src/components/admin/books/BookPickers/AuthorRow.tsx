import { type AuthorRole, authorRoleSchema } from "@shelfwise/shared";

import type { BookFormValues } from "@/lib/book-form/book-form.types";

import { ROLE_LABEL } from "./BookPickers.constants";
import { IconButton } from "./IconButton";

interface AuthorRowProps {
  author: BookFormValues["authors"][number];
  roleId: string;
  first: boolean;
  onRole: (role: AuthorRole) => void;
  onMoveUp: () => void;
  onRemove: () => void;
}

export function AuthorRow({ author, roleId, first, onRole, onMoveUp, onRemove }: AuthorRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-sm border border-line bg-surface px-3 py-2 text-sm">
      <span className="min-w-0 flex-1 truncate font-medium">{author.name}</span>
      <label className="sr-only" htmlFor={roleId}>
        Role of {author.name}
      </label>
      <select
        id={roleId}
        value={author.role}
        onChange={(e) => onRole(e.target.value as AuthorRole)}
        className="h-8 rounded-sm border border-line-strong bg-surface px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:text-base"
      >
        {authorRoleSchema.options.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABEL[r]}
          </option>
        ))}
      </select>
      <IconButton
        label={`Move ${author.name} up`}
        disabled={first}
        onClick={onMoveUp}
        path="M8 12V4M4 8l4-4 4 4"
      />
      <IconButton label={`Remove ${author.name}`} onClick={onRemove} path="M4 4l8 8M12 4l-8 8" />
    </li>
  );
}

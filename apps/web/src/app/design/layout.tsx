import { RootDocument } from "../root-document";

/** The living style guide's root layout (dev only, see page.tsx). */
export default function DesignLayout({ children }: LayoutProps<"/design">) {
  return <RootDocument lang="en">{children}</RootDocument>;
}

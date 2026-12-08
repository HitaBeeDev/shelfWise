import { RootDocument } from "../root-document";

export default function DesignLayout({ children }: LayoutProps<"/design">) {
  return <RootDocument lang="en">{children}</RootDocument>;
}

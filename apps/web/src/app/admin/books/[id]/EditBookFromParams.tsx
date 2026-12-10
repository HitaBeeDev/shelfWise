import { EditBook } from "@/components/admin/books/EditBook";

type Params = PageProps<"/admin/books/[id]">["params"];

export async function EditBookFromParams({ params }: { params: Params }) {
  return <EditBook id={decodeURIComponent((await params).id)} />;
}

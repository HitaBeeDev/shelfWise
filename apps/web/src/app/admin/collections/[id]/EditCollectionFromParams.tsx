import { EditCollection } from "@/components/admin/collections/EditCollection";

type Params = PageProps<"/admin/collections/[id]">["params"];

export async function EditCollectionFromParams({ params }: { params: Params }) {
  return <EditCollection id={decodeURIComponent((await params).id)} />;
}

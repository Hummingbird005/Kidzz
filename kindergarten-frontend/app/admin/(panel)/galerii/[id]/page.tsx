import { GalleryMediaPage } from "@/features/admin/pages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <GalleryMediaPage id={Number((await params).id)} />;
}

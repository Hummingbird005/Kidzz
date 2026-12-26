import { ProgramActivities } from "@/features/admin/modules";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ProgramActivities id={Number((await params).id)} />;
}

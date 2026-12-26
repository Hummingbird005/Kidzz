import { ScheduleActivities } from "@/features/admin/modules";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ScheduleActivities id={Number((await params).id)} />;
}

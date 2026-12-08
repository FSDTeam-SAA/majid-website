import RepairTrackView from "@/components/shared/RepairTrackView";

export const metadata = {
  title: "Repair Status | iMoScan",
  description: "Live repair status tracker.",
};

export default async function TrackRepairByCodePage({
  params,
}: {
  params: Promise<{ jobCode: string }>;
}) {
  const { jobCode } = await params;
  return <RepairTrackView initialJobCode={jobCode} />;
}

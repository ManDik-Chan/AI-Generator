import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { courses } from "@/features/nexus-live/defense/courses";
import { DefensePage } from "@/features/nexus-live/defense/page";
import { canReadPrivateProject } from "@/features/platform/registry-source";

export const dynamic = "force-dynamic";
export const metadata = { title: "课程答辩" };

export default async function CourseDefense({ params }: { params: Promise<{ slug: string; course: string }> }) {
  const { slug, course } = await params;
  const entry = courses.find(item => item.slug === course);
  if (slug !== "nexus" || !entry || !(await canReadPrivateProject(slug))) notFound();
  return <AppShell mobileTitle={entry.subject} variant="wide"><DefensePage course={entry} /></AppShell>;
}

import { lessons } from "../../../lib/course";
import { Reader } from "../../../components/site";
import { notFound } from "next/navigation";
export function generateStaticParams() {
  return lessons.map(([slug]) => ({ slug }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    i = lessons.findIndex((l) => l[0] === slug);
  if (i < 0) notFound();
  return <Reader key={slug} i={i} />;
}

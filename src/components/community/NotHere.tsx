import Link from "next/link";

export function NotHere({ text }: { text: string }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-ink bg-white p-8 text-center">
      <p className="text-lg font-bold">{text}</p>
      <Link href="/kabinet/stichka" className="btn-ghost mt-5">До стрічки</Link>
    </div>
  );
}

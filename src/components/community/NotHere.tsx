import Link from "next/link";

export function NotHere({ text }: { text: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="text-lg font-bold">{text}</p>
      <Link href="/kabinet/stichka" className="app-btn mt-5">До стрічки</Link>
    </div>
  );
}

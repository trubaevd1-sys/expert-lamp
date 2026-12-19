import { Avatar } from "@/components/Avatar";

/** Обкладинка, фото, ім'я — однаково для себе й для інших. */
export function ProfileHeader({ avatar, initials, name, username, bio, interests, meta, actions }: {
  avatar: string | null; initials: string; name: string; username?: string | null; bio: string; interests: { slug: string; title: string }[]; meta: React.ReactNode; actions: React.ReactNode;
}) {
  return (
    <section>
      <div aria-hidden className="relative h-28 overflow-hidden bg-lime md:h-36">
        <span className="absolute -right-6 top-0 h-full w-2/5 -skew-x-[16deg] bg-ink" />
        <span className="absolute right-[38%] top-0 h-full w-5 -skew-x-[16deg] bg-ink" />
        <span className="dots absolute inset-y-0 right-0 w-1/3 text-lime/50" />
      </div>
      <div className="px-5 pb-6 md:px-7">
        <div className="relative -mt-12 w-fit rounded-full bg-white p-1.5"><Avatar src={avatar} initials={initials} size={100} /></div>
        <h1 className="mt-3 text-3xl md:text-4xl">{name}</h1>
        {username && <p className="mt-1.5 break-all text-lg">@{username}</p>}
        {bio && <p className="mt-3 max-w-xl whitespace-pre-wrap [overflow-wrap:anywhere]">{bio}</p>}
        {interests.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Інтереси">
            {interests.map((d) => <li key={d.slug} className="tag bg-paper font-semibold">{d.title}</li>)}
          </ul>
        )}
        <div className="mt-3 text-graphite">{meta}</div>
        <div className="mt-5">{actions}</div>
      </div>
    </section>
  );
}

import { Avatar } from "@/components/Avatar";
import { SKILLS, coverOf, type Skill } from "@/lib/community";

function Chips({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-sm text-graphite">{label}</span>
      {items.map((t) => <span key={t} className="tag bg-paper font-semibold">{t}</span>)}
    </div>
  );
}

/** Обкладинка, фото, ім'я — однаково для себе й для інших. */
export function ProfileHeader({ cover, avatar, initials, name, username, bio, interests, skills, meta, actions }: {
  cover: string; avatar: string | null; initials: string; name: string; username?: string | null; bio: string; interests: string[]; skills: Skill[]; meta: React.ReactNode; actions: React.ReactNode;
}) {
  return (
    <section>
      <div aria-hidden className={`relative h-32 overflow-hidden md:h-44 ${coverOf(cover).cls}`}>
        <span className="absolute -right-8 top-0 h-full w-1/2 -skew-x-[16deg] bg-white/25" />
        <span className="absolute -right-8 top-0 h-full w-1/4 -skew-x-[16deg] bg-white/35" />
      </div>
      <div className="px-5 pb-6 md:px-7">
        <div className="relative -mt-16 w-fit rounded-full bg-white p-1.5"><Avatar src={avatar} initials={initials} size={112} /></div>
        <h1 className="mt-3 text-4xl md:text-5xl">{name}</h1>
        {username && <p className="mt-2 break-all text-lg text-graphite">@{username}</p>}
        {bio && <p className="mt-3 max-w-xl whitespace-pre-wrap text-lg [overflow-wrap:anywhere]">{bio}</p>}
        <Chips label="Вмію" items={skills.map((s) => SKILLS[s])} />
        <Chips label="Цікаво" items={interests} />
        <div className="mt-3 text-graphite">{meta}</div>
        <div className="mt-5">{actions}</div>
      </div>
    </section>
  );
}

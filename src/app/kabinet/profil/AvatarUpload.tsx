"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { avatarAction, removeAvatarAction } from "../actions";
import { refreshMe } from "@/lib/client-hooks";
import { Avatar } from "@/components/Avatar";
import { IconCamera, IconTrash } from "@/components/icons";

/** Зменшуємо ще в браузері: фото з телефона завеликі для частини хостингів, і метадані так не виходять з пристрою. */
async function shrink(file: File): Promise<Blob> {
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 768 / Math.min(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    return (await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.9))) ?? file;
  } catch {
    return file; // незнайомий формат — нехай вирішує сервер
  }
}

export function AvatarUpload({ src, initials }: { src: string | null; initials: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function upload(file: File) {
    setMsg(null);
    setPreview(URL.createObjectURL(file));
    start(async () => {
      const fd = new FormData();
      fd.set("avatar", await shrink(file), "avatar");
      const r = await avatarAction(fd);
      setMsg({ ok: r.ok, text: r.ok ? r.message! : r.error! });
      if (!r.ok) setPreview(null);
      refreshMeHard();
      router.refresh();
    });
  }

  function refreshMeHard() {
    setTimeout(refreshMe, 0);
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative">
        <Avatar src={preview ?? src} initials={initials} size={112} className="shadow-[5px_5px_0_#0A0A0A]" />
        {pending && <span className="absolute inset-0 grid place-items-center rounded-full bg-white/70 text-sm font-bold">…</span>}
      </div>
      <div className="space-y-2">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          id="avatar-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap gap-2">
          <label htmlFor="avatar-input" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-ink bg-lime px-4 font-bold focus-within:outline">
            <IconCamera className="size-4" /> {src ? "Змінити фото" : "Додати фото"}
          </label>
          {src && (
            <button
              type="button"
              disabled={pending}
              onClick={() => start(async () => { await removeAvatarAction(); setPreview(null); refreshMeHard(); router.refresh(); })}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white px-4 font-bold hover:bg-paper"
            >
              <IconTrash className="size-4" /> Прибрати
            </button>
          )}
        </div>
        <p className="max-w-xs text-sm text-graphite">JPG, PNG або WebP до 6 МБ. Ми обріжемо до квадрата й приберемо з файлу геолокацію. Його бачать лише учасники спільноти, якщо ти теж у ній.</p>
        {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? "" : "text-[#B42318]"}`}>{msg.text}</p>}
      </div>
    </div>
  );
}

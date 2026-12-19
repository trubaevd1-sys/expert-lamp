"use client";

import { useEffect } from "react";
import { seenActivityAction } from "../community-actions";
import { refreshUnread } from "@/lib/client-hooks";

/** Позначає активність прочитаною, коли сторінку справді відкрито, а не передзавантажено. */
export function MarkSeen() {
  useEffect(() => { seenActivityAction().then(refreshUnread, () => {}); }, []);
  return null;
}

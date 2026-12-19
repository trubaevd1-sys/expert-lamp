/** Прості лінійні іконки (stroke = currentColor). */
type P = { className?: string; title?: string };
const base = (className?: string) => ({
  className: className ?? "size-5",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.25,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});
export const IconArrow = ({ className }: P) => (<svg {...base(className)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const IconExternal = ({ className }: P) => (<svg {...base(className)}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>);
export const IconSearch = ({ className }: P) => (<svg {...base(className)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>);
export const IconBookmark = ({ className, filled }: P & { filled?: boolean }) => (<svg {...base(className)} fill={filled ? "currentColor" : "none"}><path d="M6 3h12v18l-6-4-6 4z" /></svg>);
export const IconPhone = ({ className }: P) => (<svg {...base(className)}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>);
export const IconHeart = ({ className }: P) => (<svg {...base(className)}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>);
export const IconMenu = ({ className }: P) => (<svg {...base(className)}><path d="M4 7h16M4 12h16M4 17h10" /></svg>);
export const IconClose = ({ className }: P) => (<svg {...base(className)}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const IconCalendar = ({ className }: P) => (<svg {...base(className)}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>);
export const IconUser = ({ className }: P) => (<svg {...base(className)}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>);
export const IconPin = ({ className }: P) => (<svg {...base(className)}><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>);
export const IconShield = ({ className }: P) => (<svg {...base(className)}><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></svg>);
export const IconAlert = ({ className }: P) => (<svg {...base(className)}><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17.5v.01" /></svg>);
export const IconCheck = ({ className }: P) => (<svg {...base(className)}><path d="m5 12 4.5 4.5L19 7" /></svg>);
export const IconClock = ({ className }: P) => (<svg {...base(className)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>);
export const IconSpark = ({ className }: P) => (<svg {...base(className)}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>);
export const IconLogout = ({ className }: P) => (<svg {...base(className)}><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" /></svg>);
export const IconCamera = ({ className }: P) => (<svg {...base(className)}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>);
export const IconMail = ({ className }: P) => (<svg {...base(className)}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>);
export const IconLock = ({ className }: P) => (<svg {...base(className)}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>);
export const IconTrash = ({ className }: P) => (<svg {...base(className)}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>);
export const IconChat = ({ className }: P) => (<svg {...base(className)}><path d="M4 5h16v11H10l-5 4v-4H4z" /></svg>);
export const IconPlus = ({ className }: P) => (<svg {...base(className)}><path d="M12 5v14M5 12h14" /></svg>);
export const IconBook = ({ className }: P) => (<svg {...base(className)}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5M8 7h7" /></svg>);
export const IconFeed = ({ className }: P) => (<svg {...base(className)}><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" /></svg>);
export const IconTasks = ({ className }: P) => (<svg {...base(className)}><rect x="4" y="4" width="16" height="17" rx="2.5" /><path d="M9 2.5v3M15 2.5v3M8 13l2.5 2.5L16 10" /></svg>);
export const IconGear = ({ className }: P) => (<svg {...base(className)}><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.75" /><circle cx="8" cy="17" r="2.75" /></svg>);
export const IconSend = ({ className }: P) => (<svg {...base(className)}><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" /></svg>);
export const IconTeam = ({ className }: P) => (<svg {...base(className)}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.5A6.5 6.5 0 0 1 21.5 20" /></svg>);

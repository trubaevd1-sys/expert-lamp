/**
 * Після зміни Next віддає першому запиту стару копію сторінки й оновлює її у фоні.
 * Робимо цей перший запит самі, щоб стара версія не дісталася відвідувачу.
 */
export function warmPage(slug: string) {
  fetch(`/mozhlyvosti/${slug}`, { cache: "no-store" }).catch(() => {});
}

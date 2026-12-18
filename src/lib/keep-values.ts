import { startTransition, type FormEvent } from "react";

/**
 * React очищає поля після <form action={…}>, навіть якщо сервер повернув помилку.
 * Відправляємо через onSubmit, щоб введене лишалося на місці.
 */
export function keepValues(action: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

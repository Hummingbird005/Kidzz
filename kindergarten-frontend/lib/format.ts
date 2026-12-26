const zone = "Europe/Bucharest";
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ro-RO", { timeZone: zone, ...options });
const longDate = format({ day: "numeric", month: "long", year: "numeric" });
const dateTime = format({ day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const shortDateTime = format({ day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const day = format({ day: "numeric" });
const month = format({ month: "short" });

export const formatDate = (iso: string) => longDate.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatStamp = (iso: string) => shortDateTime.format(new Date(iso));
export const dayOf = (iso: string) => day.format(new Date(iso));
export const monthOf = (iso: string) => month.format(new Date(iso)).replace(".", "");
/** "07:30:00" → "07:30" */
export const hhmm = (time: string) => time.slice(0, 5);
export const ages = (from: number, to: number) => (from === to ? `${from} ani` : `${from}–${to} ani`);
export const lines = (value = "") => value.split("\n").map((l) => l.trim()).filter(Boolean);
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : n % 100 >= 20 || (n % 100 === 0 && n > 0) ? `de ${many}` : many}`;
export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

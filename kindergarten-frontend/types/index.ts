export type Mascot = "Bee" | "Butterfly" | "Ladybug" | "Bunny" | "Bear";
export type Settings = Record<string, string>;
export interface Image { url: string; thumbUrl: string; alt: string; width: number | null; height: number | null }
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number; totalPages: number }
export interface GroupCard { id: number; name: string; slug: string; shortDescription: string; ageFromYears: number; ageToYears: number; mascot: Mascot; image: Image | null }
export interface Staff { fullName: string; title: string; bio: string; role: "Educator" | "Assistant"; photo: Image | null }
export interface GalleryCard { id: number; title: string; slug: string; description: string; category: string; groupName: string | null; groupSlug: string | null; publishedAt: string | null; cover: Image | null; imageCount: number; videoCount: number; event: { title: string; slug: string; startsAt: string; location: string } | null; preview: Photo[] }
export interface Photo { id: number; caption: string; image: Image }
export interface Video { id: number; provider: "File" | "YouTube" | "Vimeo"; title: string; externalId: string | null; url: string | null }
export interface GalleryDetail { gallery: GalleryCard; images: Photo[]; videos: Video[] }
export interface AnnouncementCard { id: number; title: string; slug: string; summary: string; publishedAt: string; isImportant: boolean; image: Image | null }
export interface AnnouncementDetail { card: AnnouncementCard; contentHtml: string; authorName: string; metaTitle: string; metaDescription: string; updatedAt: string | null }
export interface ScheduleActivity { id: number; title: string; description: string; startTime: string; endTime: string | null; icon: string }
export interface Schedule { name: string; isGeneral: boolean; activities: ScheduleActivity[] }
export interface Category { id: number; name: string; description: string; icon: string; color: string }
export interface Program { id: number; title: string; slug: string; description: string; periodStart: string | null; periodEnd: string | null; groups: { name: string; slug: string }[]; activities: { title: string; description: string; objectives: string; categoryId: number }[]; documentUrl: string | null; documentTitle: string | null }
export interface Curriculum { categories: Category[]; programs: Program[] }
export interface EventItem { id: number; title: string; slug: string; description: string; startsAt: string; endsAt: string | null; location: string; groupName: string | null; image: Image | null; albums: { title: string; slug: string; imageCount: number; videoCount: number }[] }
export interface PublicDocument { id: number; title: string; description: string; url: string }
export interface GroupDetail { card: GroupCard; description: string; educationalInfo: string; staff: Staff[]; photos: Photo[]; videos: Video[]; galleries: GalleryCard[]; schedule: Schedule | null; programs: Program[]; categories: Category[]; events: EventItem[] }

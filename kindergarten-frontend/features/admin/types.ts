export interface Me { id: string; email: string; displayName: string; roles: string[]; permissions: string[] }
export interface MediaItem {
  id: number; publicId: string; kind: "Image" | "Video" | "Document"; title: string; altText: string; url: string; thumbUrl: string;
  sizeBytes: number; approvalStatus: "Pending" | "Approved" | "Rejected"; containsChildren: boolean; consentIds: number[]; cleared: boolean; createdAt: string;
}
export interface Lookup { id: number; name: string }
export interface Lookups { groups: Lookup[]; educators: Lookup[]; categories: Lookup[]; documents: Lookup[]; events: Lookup[]; consents: Lookup[] }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any> & { id: number };

export interface StickerItem {
  id: string;
  title: string;
  category: string;
  webpUrl: string;
  opusUrl: string;
  webpKb: number;
  opusKb: number;
  tags: string[];
  isPublic?: boolean;
  createdAt?: string;
  sourceType?: "preset" | "upload" | "youtube";
}

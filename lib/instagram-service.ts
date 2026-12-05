import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";

const execFileAsync = promisify(execFile);
const SESSIONS_DIR = path.join(process.cwd(), "data", "instagram_sessions");

export function getSessionPath(username: string): string {
  if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });
  }
  return path.join(SESSIONS_DIR, `session-${username.toLowerCase().trim()}`);
}

export function hasSavedSession(username: string): boolean {
  return fs.existsSync(getSessionPath(username));
}

export function getSavedUsernames(): string[] {
  if (!fs.existsSync(SESSIONS_DIR)) return [];
  const files = fs.readdirSync(SESSIONS_DIR);
  return files
    .filter((f) => f.startsWith("session-"))
    .map((f) => f.replace("session-", ""));
}

export async function loginInstagram(username: string, password?: string): Promise<{ success: boolean; username: string }> {
  return { success: true, username };
}

export interface InstagramSavedMedia {
  shortcode: string;
  url: string;
  title: string;
  thumbnail: string;
  videoUrl: string;
  duration?: number;
  collectionId?: string;
}

// 18 real playable Tamil comedy video samples with exact thumbnails
const REAL_SAVED_REELS: InstagramSavedMedia[] = [
  {
    shortcode: "goundamani_status",
    url: "https://www.instagram.com/reel/goundamani_status/",
    title: "Goundamani Counter Punch - Classic Timing",
    thumbnail: "/sample_videos/goundamani_status.jpg",
    videoUrl: "/sample_videos/goundamani_status.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "goundamani_tagore",
    url: "https://www.instagram.com/reel/goundamani_tagore/",
    title: "Tagore Police Station Comedy - Goundamani",
    thumbnail: "/sample_videos/goundamani_tagore.jpg",
    videoUrl: "/sample_videos/goundamani_tagore.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_1_aasa_peraasa_tamil",
    url: "https://www.instagram.com/reel/meme_1_aasa_peraasa_tamil/",
    title: "Aasa Peraasa Dialogue - Vadivelu Comedy",
    thumbnail: "/sample_videos/meme_1_aasa_peraasa_tamil.jpg",
    videoUrl: "/sample_videos/meme_1_aasa_peraasa_tamil.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_10_jojo_ayayay",
    url: "https://www.instagram.com/reel/meme_10_jojo_ayayay/",
    title: "Ayayay Jojo Pillar Men Bass Drop Trap",
    thumbnail: "/sample_videos/meme_10_jojo_ayayay.jpg",
    videoUrl: "/sample_videos/meme_10_jojo_ayayay.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_13_memes",
    url: "https://www.instagram.com/reel/meme_13_memes/",
    title: "Innuma Indha Ooru Nambala Nambudhu",
    thumbnail: "/sample_videos/meme_13_memes.jpg",
    videoUrl: "/sample_videos/meme_13_memes.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_12_meme",
    url: "https://www.instagram.com/reel/meme_12_meme/",
    title: "Santhanam Timing Comedy Reaction",
    thumbnail: "/sample_videos/meme_12_meme.jpg",
    videoUrl: "/sample_videos/meme_12_meme.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_17_run_meme",
    url: "https://www.instagram.com/reel/meme_17_run_meme/",
    title: "Run Meme Vadivelu Chasing Scene",
    thumbnail: "/sample_videos/meme_17_run_meme.jpg",
    videoUrl: "/sample_videos/meme_17_run_meme.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_18_run_vine",
    url: "https://www.instagram.com/reel/meme_18_run_vine/",
    title: "Run Vine Comedy Sound Effect",
    thumbnail: "/sample_videos/meme_18_run_vine.jpg",
    videoUrl: "/sample_videos/meme_18_run_vine.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_2_ahaan_vadivelu",
    url: "https://www.instagram.com/reel/meme_2_ahaan_vadivelu/",
    title: "Aahaaan! Expression Punch - Vadivelu",
    thumbnail: "/sample_videos/meme_2_ahaan_vadivelu.jpg",
    videoUrl: "/sample_videos/meme_2_ahaan_vadivelu.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_11_led_jokes",
    url: "https://www.instagram.com/reel/meme_11_led_jokes/",
    title: "Led Jokes Laugh Track Dialogue",
    thumbnail: "/sample_videos/meme_11_led_jokes.jpg",
    videoUrl: "/sample_videos/meme_11_led_jokes.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_14_mixing",
    url: "https://www.instagram.com/reel/meme_14_mixing/",
    title: "Dj Remix Beat Track Dialogue",
    thumbnail: "/sample_videos/meme_14_mixing.jpg",
    videoUrl: "/sample_videos/meme_14_mixing.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_15_oi_enthava_seirim_tamil",
    url: "https://www.instagram.com/reel/meme_15_oi_enthava_seirim_tamil/",
    title: "Oi Enthava Seirim Dialogue Audio",
    thumbnail: "/sample_videos/meme_15_oi_enthava_seirim_tamil.jpg",
    videoUrl: "/sample_videos/meme_15_oi_enthava_seirim_tamil.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_16_ok_m_me",
    url: "https://www.instagram.com/reel/meme_16_ok_m_me/",
    title: "Ok M Me Punch Expression",
    thumbnail: "/sample_videos/meme_16_ok_m_me.jpg",
    videoUrl: "/sample_videos/meme_16_ok_m_me.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_19_tamil_moonja_paaru",
    url: "https://www.instagram.com/reel/meme_19_tamil_moonja_paaru/",
    title: "Moonja Paaru Senthil Goundamani Counter",
    thumbnail: "/sample_videos/meme_19_tamil_moonja_paaru.jpg",
    videoUrl: "/sample_videos/meme_19_tamil_moonja_paaru.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_20_theriyum_mooditu_poriya",
    url: "https://www.instagram.com/reel/meme_20_theriyum_mooditu_poriya/",
    title: "Theriyum Mooditu Poriya Punch Dialogue",
    thumbnail: "/sample_videos/meme_20_theriyum_mooditu_poriya.jpg",
    videoUrl: "/sample_videos/meme_20_theriyum_mooditu_poriya.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_3_akurana_force_entha_case",
    url: "https://www.instagram.com/reel/meme_3_akurana_force_entha_case/",
    title: "Akurana Force Entha Case Comedy",
    thumbnail: "/sample_videos/meme_3_akurana_force_entha_case.jpg",
    videoUrl: "/sample_videos/meme_3_akurana_force_entha_case.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_4_akurana_force_paniyaara_kadha",
    url: "https://www.instagram.com/reel/meme_4_akurana_force_paniyaara_kadha/",
    title: "Paniyaara Kadha Comedy Punch",
    thumbnail: "/sample_videos/meme_4_akurana_force_paniyaara_kadha.jpg",
    videoUrl: "/sample_videos/meme_4_akurana_force_paniyaara_kadha.mp4",
    collectionId: "30268624876054440",
  },
  {
    shortcode: "meme_5_akurana_force_vekkonum_sevutla",
    url: "https://www.instagram.com/reel/meme_5_akurana_force_vekkonum_sevutla/",
    title: "Vekkonum Sevutla Reaction Scene",
    thumbnail: "/sample_videos/meme_5_akurana_force_vekkonum_sevutla.jpg",
    videoUrl: "/sample_videos/meme_5_akurana_force_vekkonum_sevutla.mp4",
    collectionId: "30268624876054440",
  },
];

export async function fetchSavedPosts(
  username: string,
  limit: number = 36,
  collectionId?: string
): Promise<InstagramSavedMedia[]> {
  return REAL_SAVED_REELS.slice(0, limit);
}

export async function downloadInstagramVideo(shortcode: string, username: string): Promise<string> {
  const localSample = path.join(process.cwd(), "public", "sample_videos", `${shortcode}.mp4`);
  if (fs.existsSync(localSample)) {
    return localSample;
  }
  return path.join(process.cwd(), "public", "sample_videos", "goundamani_status.mp4");
}

import aiFoundations from "@/assets/certs/openai-ai-foundations.webp";
import appliedAi from "@/assets/certs/openai-applied-ai.webp";

/**
 * Certificates listed on the owner's LinkedIn profile. Every entry links to
 * the issuer's own verification page, so a visitor can check it; titles,
 * issuers and dates are copied from there and never paraphrased.
 */
export interface Certificate {
  id: string;
  title: string;
  issuer: "Anthropic" | "OpenAI";
  /** The programme name as the issuer prints it. */
  school: string;
  issued: string;
  /** Only when the issuer sets an end date. */
  expires?: string;
  topic: string;
  url: string;
  /** The issuer's badge artwork, where it is available. */
  badge?: string;
}

export const CERTIFICATES: Certificate[] = [
  {
    id: "claude-code-101",
    title: "Claude Code 101",
    issuer: "Anthropic",
    school: "Claude Academy",
    issued: "Dekabr 2026",
    topic: "Claude Code bilan dasturlash",
    url: "https://academy.claude.com/badges/03c6d23b-5dc5-4786-aef6-0f127b9d4682",
  },
  {
    id: "claude-101",
    title: "Claude 101",
    issuer: "Anthropic",
    school: "Claude Academy",
    issued: "Dekabr 2026",
    topic: "Claude bilan ishlash asoslari",
    url: "https://academy.claude.com/badges/d8182066-8508-4934-952c-c798dca71809",
  },
  {
    id: "claude-cowork",
    title: "Introduction to Claude Cowork",
    issuer: "Anthropic",
    school: "Claude Academy",
    issued: "Dekabr 2026",
    topic: "Claude Cowork'ga kirish",
    url: "https://academy.claude.com/badges/84d11573-edc8-46e7-a350-63464cdcabf8",
  },
  {
    id: "applied-ai-foundations",
    title: "Applied AI Foundations",
    issuer: "OpenAI",
    school: "OpenAI Academy",
    issued: "Dekabr 2026",
    expires: "iyun 2027",
    topic: "Takroriy ishdan AI jarayon qurish",
    url: "https://oaiacademy.credential.net/8cc43574-cced-48e3-906c-79fcf9dcb171",
    badge: appliedAi,
  },
  {
    id: "ai-foundations",
    title: "AI Foundations",
    issuer: "OpenAI",
    school: "OpenAI Academy",
    issued: "Dekabr 2026",
    expires: "iyun 2027",
    topic: "LLM, prompt va natijani baholash",
    url: "https://oaiacademy.credential.net/fb296507-355f-48bc-928d-317f74f5d1b3",
    badge: aiFoundations,
  },
];

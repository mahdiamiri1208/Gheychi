import type { Metadata } from "next";
import { appConfig } from "@/config/app";
import { messages } from "@/messages/fa";

const publicImage = {
  url: "/brand/og.png",
  width: 1200,
  height: 630,
  alt: messages.common.appName,
  type: "image/png",
} as const;

export function absoluteUrl(path: string): string {
  return new URL(path, `${appConfig.siteUrl.replace(/\/$/, "")}/`).toString();
}

interface SeoInput {
  title: string;
  description: string;
  path: string;
}

export function createPublicMetadata({
  title,
  description,
  path,
}: SeoInput): Metadata {
  const url = absoluteUrl(path);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: appConfig.name,
      url,
      title,
      description,
      images: [publicImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [publicImage.url],
    },
    robots: { index: true, follow: true },
  };
}

interface NoindexSeoInput {
  title: string;
  description?: string;
  path?: string;
}

export function createNoindexMetadata({
  title,
  description,
  path,
}: NoindexSeoInput): Metadata {
  return {
    title: { absolute: title },
    ...(description ? { description } : {}),
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: appConfig.name,
      ...(path ? { url: absoluteUrl(path) } : {}),
      title,
      ...(description ? { description } : {}),
      images: [publicImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      ...(description ? { description } : {}),
      images: [publicImage.url],
    },
    robots: { index: false, follow: false },
  };
}

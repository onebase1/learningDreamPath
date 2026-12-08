"use client";

import { useState } from "react";
import Image from "next/image";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface CourseImageProps {
  src?: string | null;
  alt: string;
  fallbackLabel?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  quality?: number;
}

export function CourseImage({
  src,
  alt,
  fallbackLabel,
  className,
  sizes,
  priority,
  quality,
}: CourseImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = src?.trim() || null;
  const hasError = !normalizedSrc || failedSrc === normalizedSrc;

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 via-sky-50 to-indigo-100 p-4 text-center text-slate-600",
          className
        )}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/85 shadow-sm">
          <BookOpen className="h-5 w-5 text-sky-700" />
        </div>
        {fallbackLabel && (
          <span className="line-clamp-2 max-w-[85%] text-xs font-semibold text-slate-700">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <Image
      src={normalizedSrc}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      quality={quality}
      className={cn("object-cover", className)}
      onError={() => setFailedSrc(normalizedSrc)}
    />
  );
}

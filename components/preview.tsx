"use client";

import { useMemo } from "react";
import DOMPurify from "dompurify";

interface PreviewProps {
  value: string;
}

export const Preview = ({ value }: PreviewProps) => {
  const sanitizedHtml = useMemo(() => {
    if (typeof window === "undefined") {
      return "";
    }
    return DOMPurify.sanitize(value || "", {
      ALLOWED_TAGS: [
        "p",
        "br",
        "strong",
        "b",
        "em",
        "i",
        "u",
        "s",
        "h1",
        "h2",
        "h3",
        "ul",
        "ol",
        "li",
        "blockquote",
        "span",
        "a",
      ],
      ALLOWED_ATTR: ["href", "target", "rel", "style", "class"],
    });
  }, [value]);

  return (
    <div
      className="rich-text-content text-base"
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
};

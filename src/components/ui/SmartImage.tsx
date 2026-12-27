"use client";

import React, { useState } from "react";
import Image from "next/image";
import { FALLBACK_BANNER_IMAGE, FALLBACK_PRODUCT_IMAGE } from "@/lib/images";
import { cn } from "@/lib/utils";

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  variant?: "product" | "banner";
  priority?: boolean;
  zoomOnHover?: boolean;
}

export function SmartImage({
  src,
  alt,
  className,
  imgClassName,
  variant = "product",
  priority = false,
  zoomOnHover = false,
}: SmartImageProps) {
  const fallback = variant === "banner" ? FALLBACK_BANNER_IMAGE : FALLBACK_PRODUCT_IMAGE;
  const [imgSrc, setImgSrc] = useState(src || fallback);
  const [loaded, setLoaded] = useState(false);

  React.useEffect(() => {
    setImgSrc(src || fallback);
  }, [src, fallback]);

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        variant === "banner"
          ? "bg-neutral-100 dark:bg-[#090A0D]"
          : "bg-[#F5F5F7] dark:bg-[#0D0E12]",
        className
      )}
    >
      {!loaded && (
        <div className="absolute inset-0 skeleton-shimmer" aria-hidden="true" />
      )}
      <Image
        src={imgSrc}
        alt={alt}
        fill
        sizes={variant === "banner" ? "100vw" : "(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 20vw"}
        priority={priority}
        loading={priority ? "eager" : "lazy"}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (imgSrc !== fallback) {
            setImgSrc(fallback);
          }
          setLoaded(true);
        }}
        className={cn(
          "object-cover transition-transform duration-300 ease-out",
          zoomOnHover && "group-hover:scale-105",
          imgClassName
        )}
      />
    </div>
  );
}

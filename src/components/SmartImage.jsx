import { forwardRef } from "react";

const FALLBACK_IMAGE = "/dessert-placeholder.svg";

function createUnsplashSrcSet(source) {
  try {
    const url = new URL(source, window.location.origin);
    if (url.hostname !== "images.unsplash.com") return undefined;
    const quality = url.searchParams.get("q") || "82";
    return [480, 760, 1100, 1500]
      .map((width) => {
        const candidate = new URL(url.href);
        candidate.searchParams.set("w", String(width));
        candidate.searchParams.set("q", quality);
        candidate.searchParams.set("auto", "format");
        return `${candidate.toString()} ${width}w`;
      })
      .join(", ");
  } catch {
    return undefined;
  }
}

const SmartImage = forwardRef(function SmartImage(
  {
    alt = "",
    src,
    srcSet,
    sizes = "(max-width: 600px) 92vw, (max-width: 1100px) 48vw, 30vw",
    loading = "lazy",
    decoding = "async",
    onError,
    ...props
  },
  ref
) {
  return (
    <img
      {...props}
      ref={ref}
      src={src || FALLBACK_IMAGE}
      srcSet={srcSet || (src ? createUnsplashSrcSet(src) : undefined)}
      sizes={sizes}
      alt={alt}
      loading={loading}
      decoding={decoding}
      onError={(event) => {
        const image = event.currentTarget;
        if (image.dataset.fallbackApplied !== "true") {
          image.dataset.fallbackApplied = "true";
          image.removeAttribute("srcset");
          image.src = FALLBACK_IMAGE;
        }
        onError?.(event);
      }}
    />
  );
});

export default SmartImage;

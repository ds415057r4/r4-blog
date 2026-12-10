const LOCAL_ORIGIN = "https://blog.invalid";

export function getLoginNextPath(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\x00-\x20\x7f]/.test(value)
  ) {
    return "/";
  }

  try {
    const url = new URL(value, LOCAL_ORIGIN);
    const decodedPath = decodeURIComponent(url.pathname);
    if (
      url.origin !== LOCAL_ORIGIN ||
      decodedPath.startsWith("//") ||
      /[\\\x00-\x1f\x7f]/.test(decodedPath)
    ) {
      return "/";
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

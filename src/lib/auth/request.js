export function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const requestUrl = new URL(request.url);
    const expectedHost =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      requestUrl.host;
    const expectedProtocol =
      request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
      requestUrl.protocol;
    const originUrl = new URL(origin);

    return (
      originUrl.host.toLowerCase() ===
        expectedHost.split(",")[0].trim().toLowerCase() &&
      originUrl.protocol ===
        (expectedProtocol.endsWith(":")
          ? expectedProtocol
          : `${expectedProtocol}:`)
    );
  } catch {
    return false;
  }
}

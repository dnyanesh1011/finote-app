export function labAddress(host?: string, session?: string) {
  const valid = host && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
    && host.split(".").length === 4 && host.split(".").every(part =>
      /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255);
  if (!valid || !session || !/^[a-f0-9-]{36}$/.test(session))
    throw new Error("Invalid local session. Restart with pnpm.cmd lab.");
  return { host, session };
}

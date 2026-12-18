const common = new Set(["password","passw0rd","p@ssword","qwerty","qwertyuiop","abc","admin","welcome","letmein","iloveyou","football","monkey","dragon","sunshine","finote","changeme","test","passwordabc","abcd","abcdef","abcdefgh","zxcvbn","login","secret","princess","baseball","superman"]);
export function requirements(value: string, email: string) {
  const lower = value.toLowerCase();
  return [
    [value.length >= 8 && value.length <= 4096 && Array.from(value).length >= 8, "8 to 4096 characters"],
    [/[A-Z]/.test(value), "Uppercase A-Z"], [/[a-z]/.test(value), "Lowercase a-z"],
    [/[0-9]/.test(value), "Digit 0-9"], [!/\s/u.test(value), "No whitespace"],
    [!/(.)\1\1/su.test(value), "No character repeated three times in a row"],
    [lower !== email.trim().toLowerCase(), "Different from your email"],
    [!common.has(lower.replace(/^[^a-z]+|[^a-z]+$/g,"")), "Avoid common passwords"],
  ] as const;
}
export function policyError(value: string, email: string) {
  return requirements(value,email).find(([ok]) => !ok)?.[1] ?? "";
}
export async function finishRecovery(code: string, password: string, email: string,
  confirm: (code: string, password: string) => Promise<void>) {
  const error = policyError(password,email);
  if (error) return error;
  try { await confirm(code,password); return ""; }
  catch (e) {
    const reason = (e as {code?:string})?.code;
    return reason === "auth/expired-action-code" || reason === "auth/invalid-action-code"
      ? "Request a new reset link." : "Reset unconfirmed. Check your connection.";
  }
}

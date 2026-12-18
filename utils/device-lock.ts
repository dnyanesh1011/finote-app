export type Delay = 0 | 1 | 5;
export function readDelay(value:string|null): Delay|null {
  if (value === null || value === "off") return null;
  if (value === "0" || value === "1" || value === "5") return Number(value) as Delay;
  throw new Error("Lock preference unavailable");
}
export function elapsed(delay:Delay, start:number, now:number) {
  return now < start || now - start >= delay * 60000;
}
export function capability(hardware:boolean, enrolled:boolean, strong:boolean) {
  if (!hardware) return "Biometric hardware unavailable.";
  if (!enrolled) return "Enroll biometrics in device settings first.";
  return strong ? "" : "Strong biometric authentication unavailable.";
}

export function captureOwner() {
  let queue = Promise.resolve();
  return (change:()=>Promise<void>) => {
    const task = queue.then(change);
    queue = task.catch(()=>undefined);
    return task;
  };
}

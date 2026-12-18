import { readFileSync,readdirSync } from "node:fs";
import { join } from "node:path";
import { transactionHints, eligibleWallet } from "../utils/transaction-defaults";
import { capability,elapsed,readDelay,captureOwner } from "../utils/device-lock";
import type { Wallet } from "../utils/analytics";
import { it,expect,vi } from "vitest";
import { finishRecovery, policyError } from "../utils/password-policy";
import { googleBoundary } from "../services/google-account";
import type { Auth } from "firebase/auth";
const exchange = vi.hoisted(() => vi.fn());
vi.mock("firebase/auth",()=>({GoogleAuthProvider:{credential:()=>({})},linkWithCredential:exchange,signInWithCredential:exchange}));
it("rejects weak, repeated, whitespace, common, email and oversized choices",()=>{
  for(const v of ["aB3","abcdefgh1","ABCDEFG2","Abcdefgh","Abcdefg\t9","AAAbcd12","Password1!","Qwerty123","A2@b.test","Aa1"+"ab".repeat(2047)]) expect(!!policyError(v,"a2@b.test")).toBe(true);
  for(const v of ["Garden2R","Garden2R!","Aa1x"+"ab".repeat(2046)]) expect(policyError(v,"")).toBe("");
});
it("handles provider expiry without returning credentials",async()=>{
  expect(await finishRecovery("","Garden2R","",async()=>{throw {code:"auth/expired-action-code"};})).toMatch(/new reset/);
});
it("guards Google admission, cancellation, stale callbacks, duplicate requests and account collisions",async()=>{
  const owner={uid:"a"};
  const auth={currentUser:owner} as Auth;
  const token=vi.fn(async():Promise<string|null>=>"synthetic");
  const grant=vi.fn(async()=>owner);
  let epoch=1;
  const enter=googleBoundary(auth,token,grant,()=>epoch);
  token.mockResolvedValueOnce(null);
  expect(await enter("link")).toBe("cancelled");
  grant.mockResolvedValueOnce({uid:"other"});
  expect(await enter("link")).toBe("blocked");
  const pending=enter("link");
  epoch++;
  expect(await enter("link")).toBe("blocked");
  expect(await pending).toBe("stale");
  expect(exchange).not.toHaveBeenCalled();
  exchange.mockRejectedValueOnce({code:"auth/credential-already-in-use"}).mockRejectedValueOnce({}).mockResolvedValue({user:owner});
  expect(await enter("link")).toBe("conflict");
  expect(await enter("link")).toBe("retry");
  expect(await enter("link")).toBe("accepted");
  const guest:{currentUser:typeof owner|null}={currentUser:null};
  exchange.mockImplementationOnce(()=>({user:guest.currentUser=owner}));
  expect(await googleBoundary(guest as Auth,token,grant,()=>epoch)("login")).toBe("accepted");
});

it("selects only an eligible owned default and rejects missing, corrupted and re-denominated wallets",()=>{
  const hints=transactionHints();
  const w={uid:"a",id:"w",name:"Wallet",moneyVersion:2,amount:1,amountMinorUnits:100,currencyCode:"INR",currencyOrigin:"created-v1"} as Wallet;
  const other={...w,id:"other"};
  expect(hints.pick([w,other],"a")).toBeUndefined();
  expect(hints.pick([w],"a")).toBe(w);
  hints.remember(w,"a","food");
  expect(hints.pick([w,other],"a")).toBe(w);
  expect(hints.frequency("a","food")).toBe(1);
  expect(hints.frequency("b","food")).toBe(0);
  expect(hints.pick([w],"b")).toBeUndefined();
  expect(hints.pick([other],"a")).toBeUndefined();
  expect(hints.pick([{...w,currencyCode:"USD"}],"a")).toBeUndefined();
  expect(eligibleWallet({...w,currencyOrigin:undefined},"a")).toBe(false);
  expect(eligibleWallet({...w,amountMinorUnits:NaN},"a")).toBe(false);
});
it("restricts biometric hardware, enrollment and grace windows",()=>{
  expect(capability(false,false,false)).toMatch(/hardware/);
  expect(capability(true,false,false)).toMatch(/Enroll/);
  expect(capability(true,true,false)).toMatch(/Strong/);
  expect(capability(true,true,true)).toBe("");
  expect(readDelay(null)).toBeNull();
  expect(()=>readDelay("invalid")).toThrow();
  expect(elapsed(0,5,5)).toBe(true);
  expect(elapsed(1,0,59999)).toBe(false);
  expect(elapsed(1,0,60000)).toBe(true);
  expect(elapsed(5,0,300000)).toBe(true);
  expect(elapsed(5,50,49)).toBe(true);
});
it("serializes native capture changes and recovers after failure",async()=>{
  const schedule=captureOwner();
  const calls:number[]=[];
  const first=schedule(async()=>{await Promise.resolve();calls.push(1);throw new Error();});
  const second=schedule(async()=>{calls.push(2);});
  await expect(first).rejects.toThrow();
  await second;
  expect(calls).toEqual([1,2]);
});
it("keeps one application theme, hidden scroll indicators and capture release confined to the lab",()=>{
  const files=["components","app"].flatMap(dir=>readdirSync(dir,{recursive:true,encoding:"utf8"})
    .filter(path=>path.endsWith(".tsx")).map(path=>readFileSync(join(dir,path),"utf8")));
  const sources=files.join("\n");
  expect(sources.match(/<ThemeProvider\b/g)).toHaveLength(1);
  expect(sources).not.toMatch(/allowScreenCaptureAsync|Allow synthetic screenshots|Test capture restrictions/);
  expect(sources.match(/Capture\.preventScreenCaptureAsync\(/g)).toHaveLength(1);
  for(const tag of sources.match(/<(?:FlashList|FlatList|ScrollView)\b[^>]+/g) ?? []){
    expect(tag).toContain("showsHorizontalScrollIndicator={false}");
    expect(tag).toContain("showsVerticalScrollIndicator={false}");
  }
});

it("keeps unsupported local PIN enrollment, verification and recovery closed",()=>{
  const source=["components/device-security.tsx","components/lock-screen.tsx","components/account.tsx",
    "context/device-lock.ts","utils/device-lock.ts"].map(file=>readFileSync(file,"utf8")).join("\n");
  expect(source).toContain("Local PIN unavailable");
  expect(source).not.toMatch(/Enable PIN|Change PIN|Disable PIN|Forgot PIN|[Ss]etPin|verifyPin|pinHash|pinAttempts|pinVerifier/);
  expect(source).toContain("disableDeviceFallback:true");
  expect(source).toContain('biometricsSecurityLevel:"strong"');
  expect(source).not.toContain("AsyncStorage");
});

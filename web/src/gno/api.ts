import { config } from "../config";
import { big, bool, list, num, str, type Raw } from "./amino";
import { lit, qeval } from "./rpc";
import { callRealm } from "./wallet";

// Field order mirrors the view structs in gno/r/ontab/views.gno and
// gno/r/backstage/views.gno.

export interface Plan {
  id: number;
  merchant: string;
  name: string;
  price: bigint; // ugnot per period
  period: number; // seconds
  active: boolean;
  createdAt: number;
  subscribers: number;
  revenue: bigint;
}

export interface Subscription {
  planId: number;
  planName: string;
  merchant: string;
  price: bigint;
  period: number;
  address: string;
  startedAt: number;
  expiresAt: number;
  paid: bigint;
  periods: number;
  active: boolean;
}

export interface Club {
  slug: string;
  title: string;
  bio: string;
  creator: string;
  planId: number;
  planName: string;
  price: bigint;
  period: number;
  planOpen: boolean;
  members: number;
  posts: number;
  createdAt: number;
}

export interface Post {
  author: string;
  body: string;
  at: number;
  byCreator: boolean;
}

export function toPlan(r: Raw): Plan {
  const f = list(r);
  return {
    id: num(f[0]),
    merchant: str(f[1]),
    name: str(f[2]),
    price: big(f[3]),
    period: num(f[4]),
    active: bool(f[5]),
    createdAt: num(f[6]),
    subscribers: num(f[7]),
    revenue: big(f[8]),
  };
}

function toSubscription(r: Raw): Subscription {
  const f = list(r);
  return {
    planId: num(f[0]),
    planName: str(f[1]),
    merchant: str(f[2]),
    price: big(f[3]),
    period: num(f[4]),
    address: str(f[5]),
    startedAt: num(f[6]),
    expiresAt: num(f[7]),
    paid: big(f[8]),
    periods: num(f[9]),
    active: bool(f[10]),
  };
}

function toClub(r: Raw): Club {
  const f = list(r);
  return {
    slug: str(f[0]),
    title: str(f[1]),
    bio: str(f[2]),
    creator: str(f[3]),
    planId: num(f[4]),
    planName: str(f[5]),
    price: big(f[6]),
    period: num(f[7]),
    planOpen: bool(f[8]),
    members: num(f[9]),
    posts: num(f[10]),
    createdAt: num(f[11]),
  };
}

function toPost(r: Raw): Post {
  const f = list(r);
  return { author: str(f[0]), body: str(f[1]), at: num(f[2]), byCreator: bool(f[3]) };
}

const O = config.ontabPath;
const B = config.backstagePath;

// ---- reads ----

export async function chainNow(): Promise<number> {
  return num((await qeval(O, "Now()"))[0]);
}

export async function listPlans(): Promise<Plan[]> {
  return list((await qeval(O, "ListPlans(0, 50)"))[0]).map(toPlan);
}

export async function plansOf(addr: string): Promise<Plan[]> {
  return list((await qeval(O, `PlansOf(${lit(addr)})`))[0]).map(toPlan);
}

export async function subscriptionsOf(addr: string): Promise<Subscription[]> {
  return list((await qeval(O, `SubscriptionsOf(${lit(addr)})`))[0]).map(toSubscription);
}

export async function expiresAt(planId: number, addr: string): Promise<number> {
  return num((await qeval(O, `ExpiresAt(${planId}, ${lit(addr)})`))[0]);
}

export async function listClubs(): Promise<Club[]> {
  return list((await qeval(B, "ListClubs(0, 50)"))[0]).map(toClub);
}

export async function getClub(slug: string): Promise<Club> {
  return toClub((await qeval(B, `GetClub(${lit(slug)})`))[0]);
}

export async function getPosts(slug: string): Promise<Post[]> {
  return list((await qeval(B, `Posts(${lit(slug)}, 0, 50)`))[0]).map(toPost);
}

// ---- writes (through Adena) ----

export function subscribe(caller: string, plan: { id: number; price: bigint }, periods: number) {
  return callRealm(caller, {
    pkgPath: O,
    func: "Subscribe",
    args: [String(plan.id), String(periods)],
    sendUgnot: plan.price * BigInt(periods),
  });
}

export function createPlan(caller: string, name: string, priceUgnot: bigint, periodSeconds: number) {
  return callRealm(caller, { pkgPath: O, func: "CreatePlan", args: [name, priceUgnot.toString(), String(periodSeconds)] });
}

export function createClub(caller: string, slug: string, title: string, bio: string, planId: number) {
  return callRealm(caller, { pkgPath: B, func: "CreateClub", args: [slug, title, bio, String(planId)] });
}

export function post(caller: string, slug: string, body: string) {
  return callRealm(caller, { pkgPath: B, func: "Post", args: [slug, body] });
}

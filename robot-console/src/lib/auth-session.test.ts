import {beforeEach, expect, it, vi} from "vitest";
vi.mock("next/headers", () => ({cookies: vi.fn()}));
vi.mock("@/lib/prisma", () => ({prisma: {user: {findUnique: vi.fn()}}}));
import {cookies} from "next/headers";
import {prisma} from "@/lib/prisma";
import {ADMIN_PHONE, getAccountDirectoryAccess, createAdminSmsSession, createSession, getAdminSmsSession, getSessionUser} from "./auth";
let token: string;
let adminToken: string;
const user = {id: "u1", name: "家长", role: "USER" as const, phone: "13900000000", accountType: "PARENT" as const, identityVerified: false};
beforeEach(() => {
  vi.resetAllMocks(); token = ""; adminToken = "";
  vi.mocked(cookies).mockResolvedValue({get: (key: string) => {const value = key === "gk_admin_session" ? adminToken : token; return value ? {value} : undefined;}, set: (key: string, value: string, options: unknown) => {if (key === "gk_admin_session") {adminToken = value; expect(options).toMatchObject({httpOnly: true, sameSite: "strict", path: "/", maxAge: 900});} else token = value;}, delete: (key: string) => {if (key === "gk_admin_session") adminToken = "";}} as never);
  vi.mocked(prisma.user.findUnique).mockResolvedValue({...user, sessionVersion: 0} as never);
});
it("requires a fresh SMS session and rechecks the fixed phone and admin role", async () => {
  expect(await getAdminSmsSession()).toBeNull();
  vi.mocked(prisma.user.findUnique).mockResolvedValue({id: "admin", name: "园方", phone: "13967719299", role: "ADMIN"} as never);
  await createAdminSmsSession("admin");
  expect(await getAdminSmsSession()).toMatchObject({id: "admin", role: "ADMIN", phone: "13967719299"});
  vi.mocked(prisma.user.findUnique).mockResolvedValue({id: "admin", name: "园方", phone: "13967719299", role: "USER"} as never);
  expect(await getAdminSmsSession()).toBeNull();
  vi.mocked(prisma.user.findUnique).mockResolvedValue({id: "admin", name: "园方", phone: "13800138000", role: "ADMIN"} as never);
  expect(await getAdminSmsSession()).toBeNull();
});
it("invalidates existing cookies after the stored credential version changes", async () => {
  await createSession(user);
  expect(await getSessionUser()).toMatchObject(user);
  vi.mocked(prisma.user.findUnique).mockResolvedValue({...user, sessionVersion: 1} as never);
  expect(await getSessionUser()).toBeNull();
});
it("rejects deleted accounts and refuses authentication when the database cannot confirm the session", async () => {
  await createSession(user);
  vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
  expect(await getSessionUser()).toBeNull();
  vi.mocked(prisma.user.findUnique).mockRejectedValue(new Error("database unavailable"));
  expect(await getSessionUser()).toBeNull();
});

it("opens the account directory for the signed-in school admin without an SMS cookie", async () => {
  const admin = {...user, phone: ADMIN_PHONE, role: "ADMIN" as const, sessionVersion: 0};
  await createSession(admin);
  vi.mocked(prisma.user.findUnique).mockResolvedValue(admin as never);
  expect(await getAccountDirectoryAccess()).toMatchObject({user: {id: admin.id}, viaSmsGate: false});
  vi.mocked(prisma.user.findUnique).mockResolvedValue({...admin, role: "USER"} as never);
  expect(await getAccountDirectoryAccess()).toBe("forbidden");
  vi.mocked(prisma.user.findUnique).mockResolvedValue({...admin, sessionVersion: 1} as never);
  expect(await getAccountDirectoryAccess()).toBeNull();
});
it("does not grant directory access to reviewers or parents, even with a leftover SMS cookie", async () => {
  vi.stubEnv("REVIEW_TEACHER_PHONES", "19900000001");
  await createAdminSmsSession("another-admin");
  for (const accountType of ["TEACHER", "PARENT"] as const) {
    const current = {...user, accountType, phone: "19900000001", identityVerified: true, phoneVerified: true, sessionVersion: 0};
    await createSession(current);
    vi.mocked(prisma.user.findUnique).mockResolvedValue(current as never);
    expect(await getAccountDirectoryAccess()).toBe("forbidden");
  }
});
it("keeps the standalone school administrator SMS entry", async () => {
  expect(await getAccountDirectoryAccess()).toBeNull();
  await createAdminSmsSession("admin");
  vi.mocked(prisma.user.findUnique).mockResolvedValue({id: "admin", name: "园方", phone: ADMIN_PHONE, role: "ADMIN"} as never);
  expect(await getAccountDirectoryAccess()).toMatchObject({user: {id: "admin"}, viaSmsGate: true});
});

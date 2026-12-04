import Link from "next/link";
import type {Metadata} from "next";
import {getAccountDirectoryAccess} from "@/lib/auth";
import {AdminSmsGate} from "@/components/AdminSmsGate";
import {AdminUsersDashboard} from "@/components/AdminUsersDashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title: "用户管理 | 科小贝", robots: {index: false, follow: false}};

export default async function AdminUsersPage() {
  const admin = await getAccountDirectoryAccess();
  if (admin === "forbidden") return <main className="mx-auto max-w-lg px-6 py-20 text-center"><h1 className="text-2xl font-bold">仅园方管理员可查看注册账户</h1><Link className="mt-4 inline-block underline" href="/lab">返回资源库</Link></main>;
  return admin ? <AdminUsersDashboard adminName={admin.user.name} viaSmsGate={admin.viaSmsGate} /> : <AdminSmsGate />;
}

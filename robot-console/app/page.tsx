import { AgentHome } from "@/components/AgentHome";
import { getSessionUser } from "@/lib/auth";

export default async function Home() {
  const user = await getSessionUser();
  return <AgentHome initialUser={user} />;
}

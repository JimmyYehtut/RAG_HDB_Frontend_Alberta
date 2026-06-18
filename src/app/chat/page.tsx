import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken, COOKIE_NAME } from "@/lib/auth";
import ChatInterface from "@/components/ChatInterface";

export default async function ChatPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const user = token ? await verifyToken(token) : null;

  if (!user) {
    redirect("/");
  }

  return (
    <div style={{ height: "100vh", overflow: "hidden" }}>
      <ChatInterface username={user.username} />
    </div>
  );
}

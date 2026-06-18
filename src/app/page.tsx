import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken, COOKIE_NAME } from "@/lib/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LoginForm from "@/components/LoginForm";

export default async function LoginPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token && (await verifyToken(token))) {
    redirect("/chat");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <Header />
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 16px",
          background: "#f2f2f2",
          backgroundImage: "radial-gradient(circle, #d0d0d0 0.5px, transparent 0.5px)",
          backgroundSize: "20px 20px",
        }}
      >
        <div style={{ width: "100%", maxWidth: "480px" }}>
          {/* Breadcrumb */}
          <p style={{ fontSize: "13px", color: "#666", marginBottom: "20px" }}>
            <a href="#" style={{ color: "#db0000", textDecoration: "none" }}>HDB InfoWEB</a>
            {" "}›{" "}
            <span style={{ color: "#333" }}>AI Assistant Login</span>
          </p>
          <LoginForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}

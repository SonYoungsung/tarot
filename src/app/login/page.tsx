import LoginForm from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const sp = await searchParams;
  const redirect = sp.redirect ?? "/";

  return (
    <main className="min-h-screen flex items-center justify-center bg-cream p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <h1 className="font-display text-2xl font-bold text-brand-deep">
            규은 타로
          </h1>
          <p className="text-xs text-brand-deep/50 mt-1">GYUEUN TOROT · 호스트 로그인</p>
        </div>
        <LoginForm redirect={redirect} />
      </div>
    </main>
  );
}

//package: app/auth/layout.tsx

// File: app/auth/layout.tsx

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-gradient-to-tl from-indigo-950 to-black flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {children}
      </div>
    </div>
  );
}

export default AuthLayout;

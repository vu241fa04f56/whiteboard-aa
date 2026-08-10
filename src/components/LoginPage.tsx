import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, ShieldCheck, AlertCircle, User, ArrowRight } from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const { loginWithCredential, loginAsGuest } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const handleCredential = (credential: string) => {
    setError(null);
    loginWithCredential(credential);
    onLoginSuccess?.();
  };

  const handleGuestLogin = () => {
    loginAsGuest();
    onLoginSuccess?.();
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-purple-950 via-slate-950 to-indigo-950 px-4 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-700/60 rounded-2xl shadow-2xl p-8 sm:p-10">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-900/50 mb-4">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              OneNote PDF Studio
            </h1>
            <p className="text-slate-400 text-sm mt-2 max-w-xs">
              Sign in to access your notebooks, PDFs, annotations, and Google Drive storage.
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-500 mb-6">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Secured with Google OAuth</span>
          </div>

          {/* Google Sign-in button */}
          <div className="flex flex-col items-center w-full space-y-4">
            <div className="w-full flex justify-center">
              <GoogleLogin
                onSuccess={(credentialResponse) => {
                  if (credentialResponse.credential) {
                    handleCredential(credentialResponse.credential);
                  } else {
                    setError('No credential received from Google. You can continue as Guest below.');
                  }
                }}
                onError={() => {
                  setError('Google sign-in unavailable or cancelled. You can continue as Guest below.');
                }}
                text="continue_with"
                shape="rectangular"
                size="large"
                width="320"
                theme="outline"
              />
            </div>

            <div className="relative w-full flex items-center justify-center my-2">
              <div className="border-t border-slate-800 w-full" />
              <span className="bg-slate-900 px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider shrink-0">
                OR
              </span>
            </div>

            {/* Guest Login Fallback */}
            <button
              onClick={handleGuestLogin}
              className="w-full max-w-[320px] py-2.5 px-4 bg-purple-600 hover:bg-purple-500 active:scale-98 text-white font-bold text-sm rounded-lg flex items-center justify-center space-x-2 transition-all shadow-md shadow-purple-950"
            >
              <User className="w-4 h-4" />
              <span>Continue to App (Guest Mode)</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2 text-xs text-amber-300 bg-amber-950/40 border border-amber-800/50 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-400" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-center text-xs text-slate-600 mt-6 leading-relaxed">
            Your credentials and drawings remain stored safely in your browser session or Google Drive.
          </p>
        </div>

        <p className="text-center text-xs text-slate-600 mt-6">
          &copy; {new Date().getFullYear()} OneNote PDF Studio
        </p>
      </div>
    </div>
  );
};

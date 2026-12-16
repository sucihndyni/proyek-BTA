import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { loginAdmin } from '../../services/adminApi';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Username dan kata sandi wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await loginAdmin(username.trim(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Username atau kata sandi tidak valid.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--color-page)] flex flex-col lg:flex-row lg:items-stretch">
      {/* Panel Brand Kiri (Desktop) */}
      <section
        className="hidden lg:flex lg:w-[640px] lg:m-[40px] lg:mr-0 rounded-[12px] bg-[var(--color-navy)] relative overflow-hidden p-[48px] flex-col justify-between shrink-0"
        aria-label="Belalang Tennis Academy"
      >
        <img
          src="/assets/admin-login-bg.png"
          alt=""
          className="absolute inset-0 size-full object-cover opacity-30 pointer-events-none"
        />

        <div className="relative z-10 flex flex-col gap-[12px]">
          <div className="text-[40px] leading-[48px] font-semibold text-white">
            BTA
          </div>
          <p className="m-0 text-[14px] leading-[20px] text-white">
            Belalang Tennis Academy
          </p>
        </div>

        <div className="relative z-10 flex flex-col gap-[32px] max-w-[520px]">
          <div className="h-[4px] w-[64px] bg-[var(--color-lime)]" />
          <h1 className="m-0 text-[40px] leading-[48px] font-semibold text-white">
            Kelola member, jadwal, dan pembayaran dengan mudah
          </h1>
        </div>

        <p className="relative z-10 m-0 text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-lime)] uppercase">
          PANEL ADMINISTRATOR
        </p>
      </section>

      {/* Area Form Login Kanan */}
      <section className="flex-1 min-h-screen flex flex-col items-center justify-center px-[16px] py-[32px] lg:px-[48px]">
        {/* Header Mobile */}
        <div className="w-full max-w-[464px] mb-[24px] lg:hidden flex flex-col gap-[4px]">
          <div className="text-[28px] leading-[36px] font-semibold text-[var(--color-deep)]">
            BTA
          </div>
          <p className="m-0 text-[12px] leading-[16px] text-[var(--color-muted)]">
            Belalang Tennis Academy · Panel Administrator
          </p>
        </div>

        <div className="w-full max-w-[464px] bg-white border border-[var(--color-admin-border)] rounded-[12px] p-[24px] md:p-[40px] flex flex-col gap-[24px]">
          <div className="flex flex-col gap-[8px]">
            <h2 className="m-0 text-[28px] leading-[36px] font-semibold text-[var(--color-ink)]">
              Masuk Administrator
            </h2>
            <p className="m-0 text-[14px] leading-[20px] text-[var(--color-muted)]">
              Gunakan akun administrator Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[24px]">
            <div className="flex flex-col gap-[8px]">
              <label
                htmlFor="admin-username"
                className="text-[14px] leading-[20px] font-semibold text-[var(--color-ink)]"
              >
                Username
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="Masukkan username"
                className={`h-[48px] w-full rounded-[10px] border bg-white px-[16px] text-[16px] leading-[24px] text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)] focus:ring-2 ${
                  error
                    ? 'border-[var(--color-red)] focus:ring-[var(--color-red)]/15'
                    : 'border-[var(--color-admin-border)] focus:border-[var(--color-navy)] focus:ring-[var(--color-navy)]/15'
                }`}
              />
            </div>

            <div className="flex flex-col gap-[8px]">
              <label
                htmlFor="admin-password"
                className="text-[14px] leading-[20px] font-semibold text-[var(--color-ink)]"
              >
                Kata Sandi
              </label>
              <div
                className={`h-[48px] w-full rounded-[10px] border bg-white px-[16px] flex items-center gap-[8px] focus-within:ring-2 ${
                  error
                    ? 'border-[var(--color-red)] focus-within:ring-[var(--color-red)]/15'
                    : 'border-[var(--color-admin-border)] focus-within:border-[var(--color-navy)] focus-within:ring-[var(--color-navy)]/15'
                }`}
              >
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Masukkan kata sandi"
                  className="flex-1 min-w-0 bg-transparent text-[16px] leading-[24px] text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="size-[24px] flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer shrink-0"
                >
                  {showPassword ? (
                    <Eye size={20} />
                  ) : (
                    <img src="/assets/icon-eye-off.svg" alt="" width={24} height={24} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="m-0 rounded-[10px] bg-[var(--color-red-bg)] px-[16px] py-[12px] text-[14px] leading-[20px] text-[var(--color-red)]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-[48px] w-full rounded-[10px] bg-[var(--color-button-primary)] px-[16px] text-[14px] leading-[20px] font-semibold text-white hover:bg-[var(--color-navy-hover)] disabled:cursor-wait disabled:opacity-70 cursor-pointer transition-colors"
            >
              {submitting ? 'Memeriksa...' : 'Masuk'}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
};

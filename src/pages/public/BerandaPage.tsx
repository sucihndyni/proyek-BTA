import React from 'react';
import { CourtLinePattern } from '../../components/common/CourtLinePattern';
import { ambilTautan, hubungiAdministrator } from '../../services/publicApi';
import type { KontakWhatsapp, LayananItem, ProfilLapangan } from '../../types/public';

interface BerandaPageProps {
  profil: ProfilLapangan;
  kontak: KontakWhatsapp;
  layanan: LayananItem[];
  jumlahLapangan: number;
}

export const BerandaPage: React.FC<BerandaPageProps> = ({
  profil,
  kontak,
  layanan,
  jumlahLapangan,
}) => {
  const memberClub = layanan[0] ?? {
    nama_layanan: 'Member Club',
    deskripsi: 'Latihan rutin bersama komunitas member BTA.',
  };
  const visit = layanan[1] ?? {
    nama_layanan: 'Visit',
    deskripsi: 'Main tenis dengan memilih sesi kunjungan.',
  };
  const coaching = layanan[2] ?? {
    nama_layanan: 'Coaching',
    deskripsi: 'Kembangkan permainan melalui sesi coaching.',
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-[16px] md:px-[80px] pt-[8px] md:pt-[48px] pb-[48px] md:pb-[64px] flex flex-col gap-[28px] md:gap-[64px]">
      {/* Hero Section */}
      <section className="flex flex-col md:flex-row items-start md:items-center justify-between gap-[28px] md:gap-[80px]">
        <div className="w-full md:w-[592px] flex flex-col gap-[28px] md:gap-[136px]">
          <div className="flex flex-col gap-[28px] md:gap-[56px]">
            <h1 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] text-[var(--color-deep)]">
              Lapangan tenis indoor di Pekanbaru
            </h1>
            <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)] max-w-[536px]">
              Lihat jadwal lapangan, kenali fasilitasnya, dan hubungi kami lewat WhatsApp.
            </p>
          </div>
          <div className="hidden md:block h-px w-full bg-[var(--color-border)]" />
        </div>

        <div className="relative w-full md:w-[608px] h-[248px] md:h-[456px] rounded-[24px] overflow-hidden shrink-0">
          <img
            src={profil.foto || '/assets/lapangan-indoor.png'}
            alt="Lapangan tenis indoor Belalang Tennis Academy"
            className="w-full h-full object-cover block"
          />
          <div className="hidden md:block absolute right-[24px] top-[24px]">
            <CourtLinePattern variant="hero" />
          </div>
          <div className="absolute left-[16px] bottom-[16px] md:left-[24px] md:bottom-[24px] bg-[var(--color-deep)] h-[32px] md:h-[44px] px-[16px] rounded-full md:rounded-[24px] inline-flex items-center">
            <span className="text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-cream)] uppercase whitespace-nowrap">
              {jumlahLapangan} LAPANGAN INDOOR
            </span>
          </div>
        </div>
      </section>

      {/* Fakta Singkat */}
      <section className="bg-[var(--color-deep)] rounded-[24px] text-[var(--color-cream)] p-[24px] md:px-[32px] md:py-0 md:h-[104px] flex flex-col md:grid md:grid-cols-3 md:items-center gap-[20px] md:gap-0">
        <p className="m-0 text-[16px] leading-[24px] md:pr-[24px]">
          {jumlahLapangan} lapangan indoor
        </p>
        <div className="md:border-l md:border-[var(--color-cream)]/20 md:px-[32px] md:h-[56px] flex items-center">
          <p className="m-0 text-[16px] leading-[24px]">
            Buka setiap hari 06.00 - 23.00 WIB
          </p>
        </div>
        <div className="md:border-l md:border-[var(--color-cream)]/20 md:pl-[32px] md:h-[56px] flex items-center">
          <p className="m-0 text-[16px] leading-[24px]">
            Member club, visit, dan coaching
          </p>
        </div>
      </section>

      {/* Layanan */}
      <section className="flex flex-col gap-[24px]">
        <div className="flex flex-col gap-[16px]">
          <h2 className="m-0 font-display font-semibold text-[40px] leading-[48px] text-[var(--color-deep)]">
            Layanan
          </h2>
          <div className="hidden md:block h-px w-full bg-[var(--color-border)]" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-[24px]">
          {/* Member Club */}
          <article className="md:col-span-6 relative bg-[var(--color-deep)] rounded-[24px] p-[24px] md:h-[280px] flex flex-col gap-[16px] overflow-hidden">
            <img
              src="/assets/icon-users-light.svg"
              alt=""
              width={24}
              height={24}
              className="w-[24px] h-[24px] shrink-0"
            />
            <h3 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-cream)]">
              {memberClub.nama_layanan}
            </h3>
            <p className="m-0 text-[16px] leading-[24px] text-[var(--color-cream)] max-w-[380px]">
              {memberClub.deskripsi}
            </p>
            <div className="hidden md:block absolute right-[40px] bottom-[32px]">
              <CourtLinePattern variant="card" />
            </div>
          </article>

          {/* Visit */}
          <article className="md:col-span-3 bg-white rounded-[24px] p-[24px] md:h-[280px] flex flex-col gap-[16px]">
            <img
              src="/assets/icon-calendar.svg"
              alt=""
              width={24}
              height={24}
              className="w-[24px] h-[24px] shrink-0"
            />
            <h3 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-ink)]">
              {visit.nama_layanan}
            </h3>
            <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
              {visit.deskripsi}
            </p>
          </article>

          {/* Coaching */}
          <article className="md:col-span-3 bg-[var(--color-green-bg)] rounded-[24px] p-[24px] md:h-[280px] flex flex-col gap-[16px]">
            <img
              src="/assets/icon-users-dark.svg"
              alt=""
              width={24}
              height={24}
              className="w-[24px] h-[24px] shrink-0"
            />
            <h3 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-ink)]">
              {coaching.nama_layanan}
            </h3>
            <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
              {coaching.deskripsi}
            </p>
          </article>
        </div>
      </section>

      {/* WhatsApp CTA */}
      <section className="bg-[var(--color-green)] rounded-[24px] px-[24px] py-[40px] md:px-[32px] md:py-0 md:h-[160px] flex flex-col md:flex-row items-start md:items-center justify-between gap-[24px]">
        <h2 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[40px] md:leading-[48px] text-[var(--color-cream)]">
          Temukan waktu bermain Anda.
        </h2>
        <a
          href={ambilTautan(kontak)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => {
            event.preventDefault();
            hubungiAdministrator(kontak);
          }}
          className="bg-[var(--color-lime)] hover:brightness-95 transition-all text-[var(--color-deep)] font-semibold text-[14px] leading-[20px] min-h-[48px] px-[24px] rounded-full inline-flex items-center justify-center w-full md:w-[264px] shrink-0 no-underline"
        >
          Hubungi via WhatsApp
        </a>
      </section>
    </div>
  );
};

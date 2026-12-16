import React from 'react';
import type { LayananItem, ProfilLapangan } from '../../types/public';

interface ProfilLapanganPageProps {
  profil: ProfilLapangan;
  layanan: LayananItem[];
}

export function tampilkanProfilLapangan({
  profil,
  layanan,
}: ProfilLapanganPageProps): React.ReactElement {
  return (
    <div className="w-full max-w-[1440px] mx-auto px-[16px] md:px-[80px] pt-[8px] md:pt-[72px] pb-[64px] md:pb-[96px] flex flex-col gap-[32px] md:gap-[64px]">
      <header className="flex flex-col gap-[16px]">
        <h1 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] text-[var(--color-deep)]">
          Profil Lapangan
        </h1>
        <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
          {profil.deskripsi ||
            'Belalang Tennis Academy memiliki 3 lapangan tenis indoor di Pekanbaru untuk member club, visit, dan coaching.'}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-[24px] items-stretch">
        <div className="md:col-span-6 relative h-[248px] md:h-[320px] rounded-[24px] overflow-hidden">
          <img
            src={profil.foto || '/assets/lapangan-indoor.png'}
            alt="Foto Lapangan Tenis Indoor BTA"
            className="w-full h-full object-cover block"
          />
          <div className="absolute left-[16px] bottom-[16px] md:left-[24px] md:bottom-[24px] bg-[var(--color-deep)] h-[36px] md:h-[44px] px-[16px] rounded-[24px] inline-flex items-center">
            <span className="text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-cream)] uppercase whitespace-nowrap">
              {profil.label_foto || 'LAPANGAN TENIS INDOOR'}
            </span>
          </div>
        </div>

        <div className="md:col-span-6 bg-white rounded-[24px] p-[24px] md:min-h-[320px] flex flex-col justify-between gap-[24px]">
          <div className="flex flex-col gap-[8px]">
            <span className="text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-green)] uppercase">
              ALAMAT
            </span>
            <p className="m-0 text-[16px] leading-[24px] text-[var(--color-ink)]">
              {profil.alamat ||
                'Jalan Pala 1, Sidomulyo Timur, Marpoyan Damai, Kota Pekanbaru'}
            </p>
          </div>

          <div className="h-px w-full bg-[var(--color-border)]" />

          <div className="flex flex-col gap-[8px]">
            <span className="text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-green)] uppercase">
              JAM OPERASIONAL
            </span>
            <p className="m-0 text-[16px] leading-[24px] text-[var(--color-ink)]">
              {profil.jam_operasional || 'Setiap hari, 06.00 - 23.00 WIB'}
            </p>
          </div>

          <div className="h-px w-full bg-[var(--color-border)]" />

          <div className="flex flex-col gap-[12px]">
            <span className="text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-green)] uppercase">
              LAYANAN
            </span>
            <div className="flex flex-wrap gap-[8px]">
              {layanan.map((item) => (
                <span
                  key={item.id_layanan}
                  className="bg-[var(--color-green-bg)] text-[var(--color-deep)] text-[14px] font-semibold leading-[20px] px-[16px] h-[40px] rounded-[24px] inline-flex items-center"
                >
                  {item.nama_layanan}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const ProfilLapanganPage: React.FC<ProfilLapanganPageProps> = (props) =>
  tampilkanProfilLapangan(props);

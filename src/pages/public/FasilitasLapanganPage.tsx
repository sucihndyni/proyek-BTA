import React from 'react';
import type { FasilitasItem } from '../../types/public';

interface FasilitasLapanganPageProps {
  fasilitas: FasilitasItem[];
}

function getFacilityIcon(kategori: string): string {
  const k = kategori.toUpperCase();
  if (k.includes('CAFE')) return '/assets/icon-coffee.svg';
  if (k.includes('HOMESTAY')) return '/assets/icon-hotel.svg';
  return '/assets/icon-tennis-ball.svg';
}

function getFacilityFallbackPhoto(kategori: string): string {
  const k = kategori.toUpperCase();
  if (k.includes('CAFE')) return '/assets/fasilitas-cafe.png';
  if (k.includes('HOMESTAY')) return '/assets/fasilitas-homestay.png';
  return '/assets/lapangan-indoor.png';
}

export function tampilkanFasilitasLapangan({
  fasilitas,
}: FasilitasLapanganPageProps): React.ReactElement {
  return (
    <div className="w-full max-w-[1440px] mx-auto px-[16px] md:px-[80px] pt-[8px] md:pt-[72px] pb-[48px] md:pb-[80px] flex flex-col gap-[32px] md:gap-[48px]">
      <header className="flex flex-col gap-[16px]">
        <h1 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] text-[var(--color-deep)]">
          Fasilitas Lapangan
        </h1>
        <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
          Lapangan indoor, cafe, dan homestay untuk mendukung aktivitas tenis Anda.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-[24px]">
        {fasilitas.map((item) => (
          <article
            key={item.id_fasilitas}
            className="bg-white rounded-[24px] overflow-hidden flex flex-col"
          >
            <div className="relative h-[220px] md:h-[288px] bg-[var(--color-deep)] rounded-[24px] overflow-hidden">
              <img
                src={item.foto || getFacilityFallbackPhoto(item.kategori)}
                alt={item.nama_fasilitas}
                className="w-full h-full object-cover block"
              />
              <div className="absolute left-[24px] top-[24px] bg-[var(--color-cream)] h-[36px] px-[16px] min-w-[140px] rounded-[24px] inline-flex items-center">
                <span className="text-[12px] font-semibold leading-[16px] tracking-[1.44px] text-[var(--color-deep)] uppercase">
                  {item.kategori}
                </span>
              </div>
            </div>

            <div className="p-[24px] flex flex-col gap-[16px]">
              <img
                src={getFacilityIcon(item.kategori)}
                alt=""
                width={24}
                height={24}
                className="w-[24px] h-[24px] shrink-0"
              />
              <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-ink)]">
                {item.nama_fasilitas}
              </h2>
              <p className="m-0 text-[16px] leading-[24px] text-[var(--color-muted)]">
                {item.deskripsi}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function lihatFasilitasLapangan(
  props: FasilitasLapanganPageProps,
): React.ReactElement {
  return tampilkanFasilitasLapangan(props);
}

export const FasilitasLapanganPage: React.FC<FasilitasLapanganPageProps> =
  tampilkanFasilitasLapangan;

import React from 'react';
import { Link } from 'react-router-dom';
import { BtaLogo } from './BtaLogo';
import type { KontakWhatsapp, ProfilLapangan } from '../../types/public';

interface PublicFooterProps {
  profil: ProfilLapangan;
  kontak: KontakWhatsapp;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ profil, kontak }) => {
  return (
    <footer className="w-full bg-[var(--color-deep)] text-[var(--color-cream)] mt-auto">
      <div className="max-w-[1440px] mx-auto px-[16px] py-[16px] md:px-[80px] md:py-[24px] flex flex-col gap-[24px]">
        <div className="flex flex-col md:flex-row items-start md:items-start justify-between gap-[24px]">
          <BtaLogo variant="dark" />
          <div className="flex flex-col gap-[8px] text-[16px] leading-[24px] font-normal text-left md:text-right w-full md:w-auto">
            <p className="m-0">{profil.lokasi_singkat || 'Marpoyan Damai, Kota Pekanbaru'}</p>
            <p className="m-0">{profil.jam_operasional || 'Setiap hari, 06.00 - 23.00 WIB'}</p>
            <p className="m-0">
              {kontak.no_whatsapp} ({kontak.nama_kontak})
            </p>
          </div>
        </div>

        <div className="h-px w-full bg-[var(--color-cream)] opacity-20" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-[8px] text-[12px] leading-[16px] font-normal">
          <p className="m-0">© Belalang Tennis Academy. Seluruh hak cipta dilindungi.</p>
          <Link
            to="/admin/login"
            className="text-[var(--color-cream)] hover:underline no-underline"
          >
            Masuk Administrator
          </Link>
        </div>
      </div>
    </footer>
  );
};

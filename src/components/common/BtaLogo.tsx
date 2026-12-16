import React from 'react';
import { Link } from 'react-router-dom';

interface BtaLogoProps {
  variant?: 'light' | 'dark';
}

export const BtaLogo: React.FC<BtaLogoProps> = ({ variant = 'light' }) => {
  const textColor =
    variant === 'dark' ? 'text-[var(--color-cream)]' : 'text-[var(--color-deep)]';

  return (
    <Link
      to="/"
      className="relative inline-flex items-center gap-[10px] h-[36px] no-underline shrink-0"
    >
      <span className="relative inline-block w-[30px] h-[30px] shrink-0">
        <img
          src="/assets/tennis-ball.svg"
          alt=""
          width={30}
          height={30}
          className="block w-[30px] h-[30px]"
        />
        <img
          src="/assets/ball-seams.svg"
          alt=""
          width={26}
          height={22}
          className="block w-[26px] h-[22px] absolute left-0 top-0 pointer-events-none"
        />
      </span>
      <span
        className={`font-semibold text-[24px] leading-[32px] tracking-normal ${textColor} whitespace-nowrap`}
      >
        BTA
      </span>
      <span
        className={`font-semibold text-[14px] leading-[20px] ${textColor} whitespace-nowrap`}
      >
        Belalang Tennis Academy
      </span>
    </Link>
  );
};

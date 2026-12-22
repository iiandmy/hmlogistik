import type { FC, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = {
    fill: 'none',
    stroke: 'currentColor',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
};

export const IconSearch: FC<IconProps> = props => (
    <svg width="15" height="15" viewBox="0 0 24 24" strokeWidth="2.2" {...base} {...props}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
    </svg>
);

export const IconBack: FC<IconProps> = props => (
    <svg width="14" height="14" viewBox="0 0 24 24" strokeWidth="2.4" {...base} {...props}>
        <path d="m15 18-6-6 6-6" />
    </svg>
);

export const IconLock: FC<IconProps> = props => (
    <svg width="12" height="12" viewBox="0 0 24 24" strokeWidth="2.4" {...base} {...props}>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
);

export const IconPlus: FC<IconProps> = props => (
    <svg width="14" height="14" viewBox="0 0 24 24" strokeWidth="2.4" {...base} {...props}>
        <path d="M12 5v14M5 12h14" />
    </svg>
);

export const IconX: FC<IconProps> = props => (
    <svg width="14" height="14" viewBox="0 0 24 24" strokeWidth="2.4" {...base} {...props}>
        <path d="M18 6 6 18M6 6l12 12" />
    </svg>
);

export const IconTrash: FC<IconProps> = props => (
    <svg width="14" height="14" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
);

export const IconEdit: FC<IconProps> = props => (
    <svg width="14" height="14" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />
    </svg>
);

export const IconChev: FC<IconProps> = props => (
    <svg width="12" height="12" viewBox="0 0 24 24" strokeWidth="2.6" {...base} {...props}>
        <path d="m6 9 6 6 6-6" />
    </svg>
);

export const IconCheck: FC<IconProps> = props => (
    <svg width="14" height="14" viewBox="0 0 24 24" strokeWidth="2.6" {...base} {...props}>
        <path d="m5 12 5 5 9-10" />
    </svg>
);

export const IconCal: FC<IconProps> = props => (
    <svg width="15" height="15" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M4 10h16M9 3v4M15 3v4" />
    </svg>
);

export const IconInfo: FC<IconProps> = props => (
    <svg width="15" height="15" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
    </svg>
);

export const IconTrain: FC<IconProps> = props => (
    <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <rect x="5" y="3" width="14" height="14" rx="3" />
        <path d="M5 11h14M9 21l-2-4M15 21l2-4" />
    </svg>
);

export const IconCoin: FC<IconProps> = props => (
    <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2" />
    </svg>
);

export const IconPlane: FC<IconProps> = props => (
    <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <path d="M10 14 3 11l2-2 7 1 4-5c1-1 3-1 3 0s0 2-1 3l-5 4 1 7-2 2-3-7" />
    </svg>
);

export const IconTruck: FC<IconProps> = props => (
    <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" />
        <circle cx="7" cy="18" r="2" />
        <circle cx="17" cy="18" r="2" />
    </svg>
);

export const IconUsers: FC<IconProps> = props => (
    <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .6 3.3 2.5 3.5 5.5" />
    </svg>
);

export const IconBox: FC<IconProps> = props => (
    <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
        <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </svg>
);

export const IconBook: FC<IconProps> = props => (
    <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" {...base} {...props}>
        <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z" />
        <path d="M4 19a2 2 0 0 1 2-2h13" />
    </svg>
);

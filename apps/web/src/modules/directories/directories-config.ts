import type { ReactNode } from 'react';
import { createElement } from 'react';
import { IconBook, IconBox, IconTruck, IconUsers } from '~ui';

export interface DirectoryItem {
    key: 'transporters' | 'receivers' | 'cargo';
    title: string;
    description: string;
    path: '/transporters' | '/receivers' | null;
    disabled?: boolean;
    soon?: boolean;
    icon: ReactNode;
}

export const DIRECTORY_ITEMS: DirectoryItem[] = [
    {
        key: 'transporters',
        title: 'Перевозчики',
        description: 'ЖД и авиа',
        path: '/transporters',
        icon: createElement(IconTruck),
    },
    {
        key: 'receivers',
        title: 'Получатели',
        description: 'Контрагенты',
        path: '/receivers',
        icon: createElement(IconUsers),
    },
    {
        key: 'cargo',
        title: 'Груз',
        description: 'Скоро',
        path: null,
        disabled: true,
        soon: true,
        icon: createElement(IconBox),
    },
];

export const DIRECTORY_SECTION_ICON = createElement(IconBook);

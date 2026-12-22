import type { ChangeEventHandler, FC } from 'react';
import { Affix, IconSearch, Input } from '~ui';
import styles from './transfer-list-filters.module.css';

interface Props {
    onSearchQueryChange: ChangeEventHandler<HTMLInputElement>;
    searchQuery?: string;
}

export const TransferListFilters: FC<Props> = ({
    onSearchQueryChange,
    searchQuery,
}) => (
    <div className={styles.filters}>
        <label className={styles.search}>
            <Affix widePrefix prefix={<IconSearch aria-hidden />}>
                <Input
                    type="search"
                    placeholder="Поиск по перевозчику, получателю или № накладной"
                    value={searchQuery ?? ''}
                    onChange={onSearchQueryChange}
                    autoComplete="off"
                />
            </Affix>
        </label>
    </div>
);

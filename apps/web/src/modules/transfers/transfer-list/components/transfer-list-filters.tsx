import type { ChangeEventHandler, FC } from 'react';
import { useState } from 'react';
import {
    Affix,
    Button,
    Drawer,
    IconSearch,
    Input,
    Segmented,
} from '~ui';
import { useIsMobile } from '~utils/hooks/use-is-mobile';
import styles from './transfer-list-filters.module.css';

export type DeliveryFilter = 'all' | 'transit' | 'delivered';
export type PaymentFilter = 'all' | 'unpaid' | 'overdue';

interface Props {
    onSearchQueryChange: ChangeEventHandler<HTMLInputElement>;
    searchQuery?: string;
    delivery: DeliveryFilter;
    payment: PaymentFilter;
    overdueCount: number;
    onDeliveryChange: (value: DeliveryFilter) => void;
    onPaymentChange: (value: PaymentFilter) => void;
    onReset: () => void;
    showReset: boolean;
    resultCount?: number;
}

export const TransferListFilters: FC<Props> = ({
    onSearchQueryChange,
    searchQuery,
    delivery,
    payment,
    overdueCount,
    onDeliveryChange,
    onPaymentChange,
    onReset,
    showReset,
    resultCount,
}) => {
    const isMobile = useIsMobile();
    const [filtersOpen, setFiltersOpen] = useState(false);
    const activeFiltersCount = Number(delivery !== 'all') + Number(payment !== 'all');

    const deliveryOptions = [
        { label: 'Все', value: 'all' as const },
        { label: 'В пути', value: 'transit' as const },
        { label: 'Доставлены', value: 'delivered' as const },
    ];

    const overdueLabel = overdueCount > 0 ? `С просрочкой ${overdueCount}` : 'С просрочкой';

    const paymentOptions = [
        { label: 'Любая оплата', value: 'all' as const },
        { label: 'Не оплачены', value: 'unpaid' as const },
        { label: overdueLabel, value: 'overdue' as const },
    ];

    const deliverySegmented = (
        <Segmented
            value={delivery}
            options={deliveryOptions}
            onChange={onDeliveryChange}
            aria-label="Доставка"
        />
    );

    const paymentSegmented = (
        <Segmented
            value={payment}
            options={paymentOptions}
            onChange={onPaymentChange}
            aria-label="Оплата"
        />
    );

    return (
        <div className={styles.filters}>
            <div className={styles.filtersRow}>
                <label className={styles.search}>
                    <Affix widePrefix prefix={<IconSearch aria-hidden />}>
                        <Input
                            type="search"
                            placeholder="Номер, груз, контейнер, перевозчик, получатель"
                            value={searchQuery}
                            onChange={onSearchQueryChange}
                            autoComplete="off"
                        />
                    </Affix>
                </label>
                {isMobile
                    ? (
                            <Button onClick={() => setFiltersOpen(true)} aria-label="Фильтры">
                                Фильтры
                                {activeFiltersCount > 0 ? ` · ${activeFiltersCount}` : ''}
                            </Button>
                        )
                    : (
                            <>
                                {deliverySegmented}
                                {paymentSegmented}
                            </>
                        )}
                {showReset && !isMobile && (
                    <Button variant="link" onClick={onReset}>
                        Сбросить
                    </Button>
                )}
            </div>
            <Drawer
                open={filtersOpen}
                onClose={() => setFiltersOpen(false)}
                title="Фильтры"
                footer={(
                    <Button variant="primary" onClick={() => setFiltersOpen(false)}>
                        Показать
                        {resultCount !== undefined ? ` ${resultCount}` : ''}
                    </Button>
                )}
            >
                <div className={styles.drawerFilters}>
                    {deliverySegmented}
                    {paymentSegmented}
                    {showReset && (
                        <Button variant="link" onClick={onReset}>
                            Сбросить фильтры
                        </Button>
                    )}
                </div>
            </Drawer>
        </div>
    );
};

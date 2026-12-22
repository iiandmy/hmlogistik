import type { FC } from 'react';
import { WorkInProgress } from '~components/work-in-progress';

export const CargoPage: FC = () => (
    <div>
        <h1
            className="hm-page-title"
            style={{
                margin: '0 0 16px',
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                lineHeight: 1.15,
            }}
        >
            Груз
        </h1>
        <WorkInProgress description="Справочник товаров, содержащий наименование груза и код ТН ВЭД" />
    </div>
);

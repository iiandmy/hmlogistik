import type { FC } from 'react';
import type { AviaTransferDto } from '~api/avia-transfers';
import styles from './cargo-data-column.module.css';

interface Props {
    record: AviaTransferDto;
}

export const CargoDataColumn: FC<Props> = ({ record }) => (
    <div className={styles.wrap}>
        {record.cargoData.cargoSpaces}
        {' '}
        грузовых мест ·
        {' '}
        {record.cargoData.volume}
        {' '}
        м³ ·
        {' '}
        {record.cargoData.weight}
        {' '}
        кг
    </div>
);

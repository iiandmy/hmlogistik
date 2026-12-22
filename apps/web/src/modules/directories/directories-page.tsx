import type { FC } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useReceiversList } from '~api/receivers';
import { useTransportersList } from '~api/transporters';
import { IconChev, Panel } from '~ui';
import { DIRECTORY_ITEMS } from './directories-config';
import styles from './directories-page.module.css';

export const DirectoriesPage: FC = () => {
    const navigate = useNavigate();
    const { data: transportersData } = useTransportersList();
    const { data: receiversData } = useReceiversList();

    const metaByKey: Record<string, string> = {
        transporters: `${transportersData?.items.length ?? 0} · отсрочки и исключения`,
        receivers: `${receiversData?.items.length ?? 0} · общие для ЖД и авиа`,
        cargo: 'наименование и код ТН ВЭД · скоро',
    };

    return (
        <div className={styles.page}>
            <h1 className={styles.title}>Справочники</h1>
            <Panel>
                {DIRECTORY_ITEMS.map((item) => {
                    const content = (
                        <>
                            <span className={styles.icon}>{item.icon}</span>
                            <span className={styles.body}>
                                <span className={styles.strong}>{item.title}</span>
                                <span className={styles.line}>{metaByKey[item.key] ?? item.description}</span>
                            </span>
                            {item.soon
                                ? <span className={styles.soon}>Скоро</span>
                                : item.path
                                    ? (
                                            <span className={styles.chev} aria-hidden>
                                                <IconChev />
                                            </span>
                                        )
                                    : null}
                        </>
                    );

                    if (!item.path || item.disabled) {
                        return (
                            <div
                                key={item.key}
                                className={[styles.row, styles.rowDisabled].join(' ')}
                            >
                                {content}
                            </div>
                        );
                    }

                    return (
                        <button
                            key={item.key}
                            type="button"
                            className={styles.row}
                            onClick={() => {
                                void navigate({ to: item.path! });
                            }}
                        >
                            {content}
                        </button>
                    );
                })}
            </Panel>
        </div>
    );
};

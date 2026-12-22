import type { FC } from 'react';
import { Panel } from '~ui';

interface Props {
    description: string;
}

export const WorkInProgress: FC<Props> = ({ description }) => (
    <Panel>
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--hm-muted)' }}>
            <b style={{ display: 'block', color: 'var(--hm-text)', fontSize: 15, marginBottom: 4 }}>
                Скоро
            </b>
            {description}
        </div>
    </Panel>
);

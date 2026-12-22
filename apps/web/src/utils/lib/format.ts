interface FormatDateOptions {
    short?: boolean;
}

/** Число для денежных ячеек без символа валюты — валюта в заголовке колонки. */
export const formatMoney = (value: number): string => (
    value.toLocaleString('ru-RU', {
        maximumFractionDigits: 2,
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    })
);

export const formatDate = (iso: string | null | undefined, options: FormatDateOptions = {}): string => {
    if (!iso) {
        return '—';
    }

    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    if (options.short) {
        return `${day}.${month}.${String(year).slice(-2)}`;
    }

    return `${day}.${month}.${year}`;
};

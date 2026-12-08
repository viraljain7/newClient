export const getSummaryServices = (rows) => {
  const keys = new Set(rows.flatMap((row) => Object.keys(row)));

  return [...keys]
    .filter((key) => key.endsWith('value'))
    .map((valueKey) => {
      const key = valueKey.slice(0, -'value'.length);

      return {
        key,
        valueKey,
        chargesKey: `${key}charges`,
        label: key
          .replace(/([a-z])([A-Z])/g, '$1 $2')
          .replace(/([a-zA-Z])(\d+)/g, '$1 $2')
          .replace(/[_-]/g, ' ')
          .toUpperCase()
      };
    });
};

export const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

export const formatAmount = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(toNumber(value));
import { useCallback, useEffect, useState } from 'react';
import { getUserWiseSummaryReport } from './TransactionApi';

export const useTransactions = ({
  fromDate,
  toDate,
  userId = ''
}) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refetch = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getUserWiseSummaryReport({
        fromDate,
        toDate,
        userId
      });

      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setRows([]);
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to fetch the report.'
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, userId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { rows, loading, error, refetch };
};
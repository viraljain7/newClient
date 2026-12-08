import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import * as XLSX from 'xlsx';

import { getDefaultDateRange } from '../../../shared/Helper';
import { useTransactions } from './api/useTransactions';
import { formatAmount, getSummaryServices, toNumber } from './columns';

const GstReport = () => {
  const { fromDate: defaultFrom, toDate: defaultTo } = getDefaultDateRange(0);

  const [fromDate, setFromDate] = useState(defaultFrom);
  const [toDate, setToDate] = useState(defaultTo);
  const [userId, setUserId] = useState('');

  const { rows, loading, error, refetch } = useTransactions({
    fromDate,
    toDate,
    userId
  });

  const services = useMemo(() => getSummaryServices(rows), [rows]);

  const totals = useMemo(
    () =>
      services.reduce((result, service) => {
        result[service.key] = rows.reduce(
          (sum, row) => ({
            amount: sum.amount + toNumber(row[service.valueKey]),
            charges: sum.charges + toNumber(row[service.chargesKey])
          }),
          { amount: 0, charges: 0 }
        );

        return result;
      }, {}),
    [rows, services]
  );

  const handleExport = () => {
    if (!rows.length) return;

    const headers = ['User ID', 'Name', 'Mobile'];

    services.forEach((service) => {
      headers.push(`${service.label} Amount`, `${service.label} Charges`);
    });

    const data = rows.map((row) => {
      const values = [row.user_id ?? '', row.name ?? '', row.mobile ?? ''];

      services.forEach((service) => {
        values.push(
          toNumber(row[service.valueKey]),
          toNumber(row[service.chargesKey])
        );
      });

      return values;
    });

    const totalRow = ['Grand Total', '', ''];
    services.forEach((service) => {
      totalRow.push(
        totals[service.key]?.amount ?? 0,
        totals[service.key]?.charges ?? 0
      );
    });

    const worksheet = XLSX.utils.aoa_to_sheet([
      headers,
      ...data,
      totalRow
    ]);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, 'User Wise Summary');
    XLSX.writeFile(
      workbook,
      `User-Wise-Summary-${fromDate}_${toDate}.xlsx`
    );
  };

  return (
    <Box sx={{ px: 2, pb: 2, color: 'text.primary', width: '100%' }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
        flexWrap="wrap"
        gap={2}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            User Wise Product Summary
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {rows.length} users
          </Typography>
        </Box>

        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
          <TextField
            type="date"
            label="From"
            size="small"
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
            InputLabelProps={{ shrink: true }}
          />

          <TextField
            type="date"
            label="To"
            size="small"
            value={toDate}
            onChange={(event) => setToDate(event.target.value)}
            InputLabelProps={{ shrink: true }}
          />

          <TextField
            label="User ID (optional)"
            size="small"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
          />

          <Button
            variant="contained"
            startIcon={<RefreshIcon />}
            onClick={refetch}
            disabled={loading}
          >
            Fetch
          </Button>

          <Button
            variant="outlined"
            onClick={handleExport}
            disabled={loading || rows.length === 0}
          >
            Export
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : rows.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 3 }}>
          No report data found for the selected filters.
        </Typography>
      ) : (
        <TableContainer sx={{ maxHeight: '70vh' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>User ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>User Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Mobile</TableCell>

                {services.map((service) => (
                  <TableCell key={service.key} sx={{ fontWeight: 700 }}>
                    {service.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.user_id} hover>
                  <TableCell>{row.user_id}</TableCell>
                  <TableCell>{row.name || '—'}</TableCell>
                  <TableCell>{row.mobile || '—'}</TableCell>

                  {services.map((service) => (
                    <TableCell key={service.key}>
                      <Typography variant="body2">
                        Amount: {formatAmount(row[service.valueKey])}
                      </Typography>
                      <Typography variant="body2" color="primary.main">
                        Charges: {formatAmount(row[service.chargesKey])}
                      </Typography>
                    </TableCell>
                  ))}
                </TableRow>
              ))}

              <TableRow>
                <TableCell colSpan={3} sx={{ fontWeight: 800 }}>
                  Grand Total
                </TableCell>

                {services.map((service) => (
                  <TableCell key={service.key}>
                    <Typography variant="body2" fontWeight={800}>
                      Amount: {formatAmount(totals[service.key]?.amount)}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="success.main"
                      fontWeight={800}
                    >
                      Charges: {formatAmount(totals[service.key]?.charges)}
                    </Typography>
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default GstReport;
import {
  Drawer,
  Box,
  Card,
  CardContent,
  Typography,
  IconButton,
  TextField,
  Autocomplete,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Button
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BlueButton } from '../../../../components/CommonComponent';
import {
  addBankAccount,
  bankAccountRegister,
  bankAccountVerify,
  fetchBanks,
  fetchUserPayoutDetails
} from '../payoutApi';

const EMPTY_FORM = {
  bank: '',
  ifsc: '',
  account: '',
  name: '',
  email: ''
};

const RESULT_ROWS = [
  ['Beneficiary Name', 'beneficiaryName'],
  ['Bene Code', 'beneCode'],
  ['Bank Name', 'bankName'],
  ['Account Number', 'accountNumber'],
  ['IFSC Code', 'ifscCode'],
  ['Mobile Number', 'mobileNumber'],
  ['Email Id', 'email']
];

function AddBankDrawer({ open, onClose, payoutUser, setLoading, setPayoutUser }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [bankList, setBankList] = useState([]);
  const [resultOpen, setResultOpen] = useState(false);
  const [registerResult, setRegisterResult] = useState(null);
  const [payoutId, setPayoutId] = useState(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const getBanks = async () => {
      try {
        const res = await fetchBanks();
        setBankList(res?.data || []);
      } catch (error) {
        console.error('Fetch Banks Error:', error);
        toast.error('Failed to load banks');
      }
    };

    getBanks();
  }, []);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const closeResult = () => {
    setResultOpen(false);
    setRegisterResult(null);
    setPayoutId(null);
    setForm(EMPTY_FORM);
    onClose?.();
  };

  const refreshPayoutDetails = async (mobile) => {
    const response = await fetchUserPayoutDetails(mobile);
    setPayoutUser(response?.data || []);
  };

  const handleVerifyAccount = async () => {
    if (!payoutId) {
      toast.error('Payout account ID is missing');
      return;
    }

    try {
      setVerifying(true);

      const response = await bankAccountVerify(payoutId);

      if (response?.statuscode !== 'TXN') {
        toast.error(response?.message || 'Account verification failed');
        return;
      }

      toast.success(response?.message || 'Account verified successfully');

      const mobile = payoutUser?.[0]?.mobile;
      if (mobile) {
        await refreshPayoutDetails(mobile);
      }

      closeResult();
    } catch (error) {
      console.error('Verify Account Error:', error);
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Something went wrong'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleAddBankAccount = async () => {
    const bankName = form.bank.trim();
    const ifsc = form.ifsc.trim().toUpperCase();
    const account = form.account.trim();
    const userName = form.name.trim();
    const email = form.email.trim();
    const mobile = payoutUser?.[0]?.mobile;

    if (!bankName || !ifsc || !account || !userName || !email || !mobile) {
      toast.error('All fields are required');
      return;
    }

    try {
      setLoading(true);

      const response = await addBankAccount(
        bankName,
        account,
        ifsc,
        userName,
        mobile,
        email
      );

      if (response?.statuscode !== 'TXN') {
        toast.error(response?.message || 'Failed to add bank account');
        return;
      }

      toast.success(response?.message || 'Bank added successfully');

      const txnID = `T${response.id}${Date.now()}`;
      const registrationResponse = await bankAccountRegister(
        response.payout_id,
        txnID,
        email
      );

      await refreshPayoutDetails(mobile);
      setForm(EMPTY_FORM);

      if (registrationResponse?.statuscode === 'TXN') {
        setRegisterResult(registrationResponse);
        setPayoutId(response.payout_id);
        setResultOpen(true);
      } else {
        toast.error(
          registrationResponse?.message ||
            'Bank added, but beneficiary registration failed'
        );
        onClose?.();
      }
    } catch (error) {
      console.error('Add Bank Error:', error);
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  };

  const beneficiary = registerResult?.data;

  return (
    <>
      <Drawer anchor="right" open={open} onClose={onClose}>
        <Box sx={{ width: { xs: 320, sm: 380 }, height: '100%' }}>
          <Card sx={{ height: '100%', borderRadius: 0 }}>
            <CardContent>
              <Box position="relative" mb={4}>
                <Typography fontWeight={700}>Add Bank Account</Typography>

                <IconButton
                  aria-label="Close"
                  onClick={onClose}
                  sx={{
                    position: 'absolute',
                    right: 0,
                    top: '50%',
                    transform: 'translateY(-50%)'
                  }}
                >
                  <CloseIcon />
                </IconButton>
              </Box>

              <Box display="flex" flexDirection="column" gap={2}>
                <Autocomplete
                  options={bankList}
                  getOptionLabel={(option) => option?.name || ''}
                  value={bankList.find((bank) => bank.name === form.bank) || null}
                  onChange={(event, bank) => {
                    setForm((current) => ({
                      ...current,
                      bank: bank?.name || '',
                      ifsc: bank?.ifsc?.toUpperCase() || ''
                    }));
                  }}
                  renderInput={(params) => (
                    <TextField {...params} label="Select Bank" />
                  )}
                />

                <TextField
                  label="IFSC Code"
                  value={form.ifsc}
                  onChange={(event) =>
                    updateForm('ifsc', event.target.value.toUpperCase())
                  }
                />

                <TextField
                  label="Account Number"
                  value={form.account}
                  inputProps={{ inputMode: 'numeric' }}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (/^\d*$/.test(value)) {
                      updateForm('account', value);
                    }
                  }}
                />

                <TextField
                  label="Account Holder Name"
                  value={form.name}
                  onChange={(event) => updateForm('name', event.target.value)}
                />

                <TextField
                  label="Email Id"
                  type="email"
                  value={form.email}
                  onChange={(event) => updateForm('email', event.target.value)}
                />

                <BlueButton label="Add Bank" onClick={handleAddBankAccount} />
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Drawer>

      <Dialog
        open={resultOpen}
        onClose={verifying ? undefined : closeResult}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 700, pr: 6 }}>
          Beneficiary Registered
          <IconButton
            aria-label="Close"
            onClick={closeResult}
            disabled={verifying}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          {RESULT_ROWS.filter(([, key]) => beneficiary?.[key]).map(
            ([label, key], index, rows) => (
              <Box key={key}>
                <Box display="flex" justifyContent="space-between" gap={2} py={1}>
                  <Typography variant="body2" color="text.secondary">
                    {label}
                  </Typography>
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    sx={{ wordBreak: 'break-all', textAlign: 'right' }}
                  >
                    {beneficiary[key]}
                  </Typography>
                </Box>
                {index < rows.length - 1 && <Divider />}
              </Box>
            )
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={closeResult} disabled={verifying}>
            Close
          </Button>
          <Button
            onClick={handleVerifyAccount}
            variant="contained"
            disabled={verifying || !payoutId}
          >
            {verifying ? 'Verifying...' : 'Verify Account'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default AddBankDrawer;
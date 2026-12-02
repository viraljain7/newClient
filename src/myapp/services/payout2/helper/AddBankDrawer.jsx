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
import { addBankAccount, bankAccountRegister, bankAccountVerify, fetchBanks, fetchUserPayoutDetails } from '../payoutApi';

const EMPTY_FORM = { bank: '', ifsc: '', account: '', name: '', email: '' };

// Rows shown in the result modal: [label, key in res2.data]
const RESULT_ROWS = [
  ['Beneficiary Name', 'beneficiaryName'],
  ['Bene Code', 'beneCode'],
  ['Bank Name', 'bankName'],
  ['Account Number', 'accountNumber'],
  ['IFSC Code', 'ifscCode'],
  ['Mobile Number', 'mobileNumber'],
  ['Email Id', 'emailId']
];

function AddBankDrawer({ open, onClose, payoutUser, setLoading, setPayoutUser }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [bankList, setBankList] = useState([]);

  // Result modal (res2)
  const [resultOpen, setResultOpen] = useState(false);
  const [registerResult, setRegisterResult] = useState(null); // full res2 object
  const [payoutId, setPayoutId] = useState(null); // res.payout_id, needed for verify
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const getBanks = async () => {
      try {
        if (bankList.length === 0) {
          const res = await fetchBanks();
          setBankList(res?.data || []);
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to load banks');
      }
    };

    getBanks();
  }, []);

  const handleCloseResult = () => {
    setResultOpen(false);
    setRegisterResult(null);
    setPayoutId(null);
    onClose && onClose(); // close the drawer together with the modal
  };

  const handleVerifyAccount = async () => {
    try {
      setVerifying(true);

      const res3 = await bankAccountVerify(payoutId);

      if (res3?.statuscode === 'TXN') {
        toast.success(res3?.message || 'Account verified successfully');

        // Refresh list so the new status shows up
        const mobile = payoutUser?.[0]?.mobile;
        const fetchUser = await fetchUserPayoutDetails(mobile);
        setPayoutUser(fetchUser?.data);

        handleCloseResult();
      } else {
        toast.error(res3?.message || 'Account verification failed');
      }
    } catch (error) {
      console.error('Verify Account Error:', error);
      toast.error(error?.response?.data?.message || error?.message || 'Something went wrong');
    } finally {
      setVerifying(false);
    }
  };

  const handleAddBankAccount = async () => {
    try {
      setLoading(true);

      const { bank: bankName, ifsc, account, name: userName, email } = form;
      const mobile = payoutUser?.[0]?.mobile;

      // ✅ Validation
      if (!ifsc || !account || !bankName || !userName || !mobile || !email) {
        toast.error('All fields are required');
        return;
      }

      // ✅ API Call
      const res = await addBankAccount(bankName, account, ifsc, userName, mobile, email);

      if (res?.statuscode === 'TXN') {
        toast.success(res?.message || 'Bank added successfully');

        const txnID = `T${res.id}${Date.now()}`;

        const res2 = await bankAccountRegister(res.payout_id, txnID, email);

        // ✅ Refresh user data
        const fetchUser = await fetchUserPayoutDetails(mobile);
        setPayoutUser(fetchUser?.data);

        // ✅ Reset form
        setForm(EMPTY_FORM);

        // ✅ Show res2 in modal (drawer stays open behind it, closes with the modal)
        if (res2?.statuscode === 'TXN') {
          setRegisterResult(res2);
          setPayoutId(res.payout_id);
          setResultOpen(true);
        } else {
          toast.error(res2?.message || 'Bank added but beneficiary registration failed');
          onClose && onClose();
        }
      } else {
        toast.error(res?.message || 'Failed to add bank account');
      }
    } catch (error) {
      console.error('Add Bank Error:', error);

      toast.error(error?.response?.data?.message || error?.message || 'Something went wrong');
    } finally {
      setLoading(false); // ✅ always runs
    }
  };

  const bene = registerResult?.data;

  return (
    <>
      <Drawer anchor="right" open={open} onClose={onClose}>
        <Box sx={{ width: 380, height: '100%' }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              {/* 🔹 Header */}
              <Box position="relative" mb={4}>
                <Typography fontWeight={700}>Add Bank Account</Typography>

                <IconButton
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

              {/* 🔹 Form */}
              <Box display="flex" flexDirection="column" gap={2}>
                <Autocomplete
                  options={bankList}
                  getOptionLabel={(option) => option.name || ''}
                  value={bankList.find((b) => b.name === form.bank) || null}
                  onChange={(e, val) => {
                    // val is null when the user clears the field
                    setForm({ ...form, bank: val?.name || '', ifsc: val?.ifsc || '' });
                  }}
                  renderInput={(params) => <TextField {...params} label="Select Bank" />}
                />

                {/* IFSC */}
                <TextField label="IFSC Code" value={form.ifsc} onChange={(e) => setForm({ ...form, ifsc: e.target.value.toUpperCase() })} />

                {/* Account Number */}
                <TextField
                  label="Account Number"
                  value={form.account}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!/^\d*$/.test(val)) return;
                    setForm({ ...form, account: val });
                  }}
                />

                {/* Account Holder */}
                <TextField label="Account Holder Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />

                <TextField label="Email Id" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />

                {/* Submit */}
                <BlueButton label="Add Bank" onClick={handleAddBankAccount} />
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Drawer>

      {/* 🔹 res2 result modal */}
      <Dialog open={resultOpen} onClose={handleCloseResult} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700, pr: 6 }}>
          Beneficiary Registered
          <IconButton onClick={handleCloseResult} sx={{ position: 'absolute', right: 8, top: 8 }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          {RESULT_ROWS.filter(([, key]) => bene?.[key]).map(([label, key], i, arr) => (
            <Box key={key}>
              <Box display="flex" justifyContent="space-between" gap={2} py={1}>
                <Typography variant="body2" color="text.secondary">
                  {label}
                </Typography>
                <Typography variant="body2" fontWeight={600} sx={{ wordBreak: 'break-all', textAlign: 'right' }}>
                  {bene[key]}
                </Typography>
              </Box>
              {i < arr.length - 1 && <Divider />}
            </Box>
          ))}
        </DialogContent>

        <DialogActions>
          <Button onClick={handleCloseResult} disabled={verifying}>
            Close
          </Button>
          <Button onClick={handleVerifyAccount} variant="contained" disabled={verifying || !payoutId}>
            {verifying ? 'Verifying...' : 'Verify Account'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default AddBankDrawer;
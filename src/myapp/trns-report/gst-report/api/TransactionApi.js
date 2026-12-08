// It should add the bearer token through your existing auth interceptor.

import api from "../../../../shared/BaseApi";

const USER_SUMMARY_ENDPOINT =
  '/statement/user-wise-summary-report';

const toApiDate = (date) => {
  if (!date) return '';

  const [year, month, day] = date.split('-');
  return `${day}-${month}-${year}`;
};

export const getUserWiseSummaryReport = async ({
  fromDate,
  toDate,
  userId = ''
}) => {
  const formData = new FormData();

  formData.append('from_date', toApiDate(fromDate));
  formData.append('to_date', toApiDate(toDate));
  formData.append('user_id', userId.trim());

  const response = await api.post(USER_SUMMARY_ENDPOINT, formData);

  return response.data?.data ?? [];
};
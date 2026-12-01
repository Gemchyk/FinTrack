import { api } from '../../store/api';
import type { MonthTotals } from '../../../../shared/api-types';

const balanceApi = api.injectEndpoints({
  endpoints: (build) => ({
    balance: build.query<MonthTotals, string>({
      query: (month) => `/balance?month=${month}`,
      providesTags: ['Balance'],
    }),
  }),
});

export const { useBalanceQuery } = balanceApi;

/** Passed from /withdraw → /withdraw/confirm (location state). */
export interface WithdrawDraftState {
  amount_thb: number;
  payment_method_id: number;
  bank_code?: string;
  promptpay_id?: string;
  fee_thb: number;
  total_debit_thb: number;
  destination_label: string;
  destination_detail: string;
  method_type: 'bank_account' | 'promptpay';
}

/** Passed from /scan-to-pay → /scan-to-pay/confirm (location state). */
export interface ScanTransferDraftState {
  amount_thb: number;
  promptpay_id: string;
  fee_thb: number;
  total_debit_thb: number;
}

/** Returned after a successful withdrawal or scan transfer (location state) for the modal. */
export interface WithdrawSuccessSnapshot {
  merchant_order_id: string;
  amount_thb: number;
  fee_thb: number;
  total_debit_thb: number;
  destination_label: string;
  destination_detail: string;
}

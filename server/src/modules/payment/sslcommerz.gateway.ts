import { env } from '../../config/env.js';

export interface SslCommerzInitPayload {
  tran_id: string;
  total_amount: number;
  currency: 'BDT';
  success_url: string;
  fail_url: string;
  cancel_url: string;
  ipn_url: string;
  cus_name: string;
  cus_email: string;
  cus_phone: string;
  cus_add1: string;
  cus_city: string;
  cus_country: string;
  shipping_method: 'NO';
  product_name: string;
  product_category: string;
  product_profile: 'general';
}

export interface SslCommerzInitResponse {
  status: string;
  failedreason?: string;
  sessionkey?: string;
  GatewayPageURL?: string;
}

export interface SslCommerzValidationResponse {
  status: string;
  tran_date?: string;
  tran_id?: string;
  val_id?: string;
  amount?: string;
  store_amount?: string;
  currency?: string;
  bank_tran_id?: string;
  card_type?: string;
  card_issuer?: string;
  store_id?: string;
}

function getGatewayBaseUrl(): string {
  return env.SSLCOMMERZ_MODE === 'production'
    ? env.SSLCOMMERZ_PRODUCTION_URL
    : env.SSLCOMMERZ_SANDBOX_URL;
}

export const sslcommerzGateway = {
  isConfigured(): boolean {
    return Boolean(env.SSLCOMMERZ_STORE_ID && env.SSLCOMMERZ_STORE_PASSWORD);
  },

  async initiateCheckout(
    payload: SslCommerzInitPayload
  ): Promise<SslCommerzInitResponse> {
    if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASSWORD) {
      throw new Error('SSLCommerz credentials are not configured');
    }

    const body = new URLSearchParams({
      store_id: env.SSLCOMMERZ_STORE_ID,
      store_passwd: env.SSLCOMMERZ_STORE_PASSWORD,
      tran_id: payload.tran_id,
      total_amount: String(payload.total_amount),
      currency: payload.currency,
      success_url: payload.success_url,
      fail_url: payload.fail_url,
      cancel_url: payload.cancel_url,
      ipn_url: payload.ipn_url,
      cus_name: payload.cus_name,
      cus_email: payload.cus_email,
      cus_phone: payload.cus_phone,
      cus_add1: payload.cus_add1,
      cus_city: payload.cus_city,
      cus_country: payload.cus_country,
      shipping_method: payload.shipping_method,
      product_name: payload.product_name,
      product_category: payload.product_category,
      product_profile: payload.product_profile,
    });

    const response = await fetch(
      `${getGatewayBaseUrl()}/gwprocess/v4/api.php`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
        signal: AbortSignal.timeout(15_000),
      }
    );

    if (!response.ok) {
      throw new Error(
        `SSLCommerz initiation HTTP error: ${response.status}`
      );
    }

    return (await response.json()) as SslCommerzInitResponse;
  },

  async validateTransaction(
    valId: string
  ): Promise<SslCommerzValidationResponse> {
    if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASSWORD) {
      throw new Error('SSLCommerz credentials are not configured');
    }

    const qs = new URLSearchParams({
      val_id: valId,
      store_id: env.SSLCOMMERZ_STORE_ID,
      store_passwd: env.SSLCOMMERZ_STORE_PASSWORD,
      format: 'json',
    });

    const response = await fetch(
      `${getGatewayBaseUrl()}/validator/api/validationserverAPI.php?${qs.toString()}`,
      { signal: AbortSignal.timeout(15_000) }
    );

    if (!response.ok) {
      throw new Error(
        `SSLCommerz validation HTTP error: ${response.status}`
      );
    }

    return (await response.json()) as SslCommerzValidationResponse;
  },
};

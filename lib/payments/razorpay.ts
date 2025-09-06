import Razorpay from 'razorpay'
import crypto from 'crypto'

if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  throw new Error('Razorpay API keys are not configured')
}

export const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
})

export interface RazorpayOrderData {
  amount: number // Amount in paise
  currency: string
  receipt: string
  notes?: Record<string, string>
}

export interface RazorpayPaymentVerification {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

/**
 * Create a Razorpay order
 */
export async function createRazorpayOrder(orderData: RazorpayOrderData) {
  try {
    const order = await razorpay.orders.create({
      amount: orderData.amount,
      currency: orderData.currency,
      receipt: orderData.receipt,
      notes: orderData.notes || {},
    })

    return {
      success: true,
      order,
    }
  } catch (error) {
    console.error('Razorpay order creation failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create order',
    }
  }
}

/**
 * Verify Razorpay payment signature
 */
export function verifyRazorpayPayment(verification: RazorpayPaymentVerification): boolean {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = verification

    const body = razorpay_order_id + '|' + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(body.toString())
      .digest('hex')

    return expectedSignature === razorpay_signature
  } catch (error) {
    console.error('Razorpay signature verification failed:', error)
    return false
  }
}

/**
 * Fetch payment details from Razorpay
 */
export async function getRazorpayPayment(paymentId: string) {
  try {
    const payment = await razorpay.payments.fetch(paymentId)
    return {
      success: true,
      payment,
    }
  } catch (error) {
    console.error('Failed to fetch Razorpay payment:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch payment',
    }
  }
}

/**
 * Refund a Razorpay payment
 */
export async function refundRazorpayPayment(
  paymentId: string,
  amount?: number,
  notes?: Record<string, string>
) {
  try {
    const refundData: { amount?: number; notes?: Record<string, string> } = {}
    
    if (amount) {
      refundData.amount = amount
    }
    
    if (notes) {
      refundData.notes = notes
    }

    const refund = await razorpay.payments.refund(paymentId, refundData)
    
    return {
      success: true,
      refund,
    }
  } catch (error) {
    console.error('Razorpay refund failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to process refund',
    }
  }
}

/**
 * Convert rupees to paise for Razorpay
 */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100)
}

/**
 * Convert paise to rupees from Razorpay
 */
export function paiseToRupees(paise: number): number {
  return paise / 100
}

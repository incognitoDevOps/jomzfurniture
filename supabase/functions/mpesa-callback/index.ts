import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface MpesaCallbackItem {
  Name: string
  Value: string | number
}

interface MpesaCallbackBody {
  Body: {
    stkCallback: {
      MerchantRequestID: string
      CheckoutRequestID: string
      ResultCode: number
      ResultDesc: string
      CallbackMetadata?: {
        Item: MpesaCallbackItem[]
      }
    }
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const callback: MpesaCallbackBody = await req.json()
    const { stkCallback } = callback.Body

    console.log('M-Pesa callback received:', JSON.stringify(callback))

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    const checkoutRequestId = stkCallback.CheckoutRequestID
    const resultCode = stkCallback.ResultCode
    const resultDesc = stkCallback.ResultDesc

    // Extract callback metadata if payment was successful
    let mpesaReceiptNumber: string | null = null
    let transactionDate: string | null = null

    if (resultCode === 0 && stkCallback.CallbackMetadata) {
      const metadata = stkCallback.CallbackMetadata.Item
      
      for (const item of metadata) {
        if (item.Name === 'MpesaReceiptNumber') {
          mpesaReceiptNumber = String(item.Value)
        }
        if (item.Name === 'TransactionDate') {
          // Convert M-Pesa date format (YYYYMMDDHHmmss) to ISO string
          const dateStr = String(item.Value)
          if (dateStr.length === 14) {
            const year = dateStr.substring(0, 4)
            const month = dateStr.substring(4, 6)
            const day = dateStr.substring(6, 8)
            const hour = dateStr.substring(8, 10)
            const minute = dateStr.substring(10, 12)
            const second = dateStr.substring(12, 14)
            transactionDate = `${year}-${month}-${day}T${hour}:${minute}:${second}+03:00`
          }
        }
      }
    }

    // Update mpesa_transactions table
    const { error: transactionError } = await supabase
      .from('mpesa_transactions')
      .update({
        result_code: resultCode,
        result_desc: resultDesc,
        mpesa_receipt_number: mpesaReceiptNumber,
        transaction_date: transactionDate,
        updated_at: new Date().toISOString(),
      })
      .eq('checkout_request_id', checkoutRequestId)

    if (transactionError) {
      console.error('Failed to update transaction:', transactionError)
    }

    // Update order status based on payment result
    const paymentStatus = resultCode === 0 ? 'paid' : 'failed'
    const orderStatus = resultCode === 0 ? 'confirmed' : 'pending'

    const { error: orderError } = await supabase
      .from('orders')
      .update({
        payment_status: paymentStatus,
        status: orderStatus,
        mpesa_receipt_number: mpesaReceiptNumber,
        updated_at: new Date().toISOString(),
      })
      .eq('mpesa_checkout_request_id', checkoutRequestId)

    if (orderError) {
      console.error('Failed to update order:', orderError)
    }

    console.log(`Payment ${resultCode === 0 ? 'successful' : 'failed'} for checkout ${checkoutRequestId}`)

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error processing M-Pesa callback:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

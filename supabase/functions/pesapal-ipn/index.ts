import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Use sandbox for testing, production for live
const PESAPAL_BASE_URL = Deno.env.get('PESAPAL_ENV') === 'live' 
  ? 'https://pay.pesapal.com/v3/api'
  : 'https://cybqa.pesapal.com/pesapalv3/api'

async function getAuthToken(consumerKey: string, consumerSecret: string): Promise<string> {
  const response = await fetch(`${PESAPAL_BASE_URL}/Auth/RequestToken`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      consumer_key: consumerKey,
      consumer_secret: consumerSecret,
    }),
  })

  if (!response.ok) {
    throw new Error('Failed to authenticate with Pesapal')
  }

  const data = await response.json()
  return data.token
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const CONSUMER_KEY = Deno.env.get('PESAPAL_CONSUMER_KEY')!
    const CONSUMER_SECRET = Deno.env.get('PESAPAL_CONSUMER_SECRET')!
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // Parse query parameters (IPN comes as GET request)
    const url = new URL(req.url)
    const orderTrackingId = url.searchParams.get('OrderTrackingId')
    const orderMerchantReference = url.searchParams.get('OrderMerchantReference')
    const orderNotificationType = url.searchParams.get('OrderNotificationType')

    console.log('Pesapal IPN received:', { orderTrackingId, orderMerchantReference, orderNotificationType })

    if (!orderTrackingId) {
      return new Response(
        JSON.stringify({ error: 'Missing OrderTrackingId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get auth token to query transaction status
    const token = await getAuthToken(CONSUMER_KEY, CONSUMER_SECRET)

    // Query transaction status from Pesapal
    const statusResponse = await fetch(
      `${PESAPAL_BASE_URL}/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`,
      {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      }
    )

    const statusData = await statusResponse.json()
    console.log('Transaction status:', JSON.stringify(statusData))

    // Map Pesapal status to our payment status
    let paymentStatus: 'pending' | 'completed' | 'failed' = 'pending'
    let orderStatus: 'pending' | 'confirmed' = 'pending'

    switch (statusData.payment_status_description?.toUpperCase()) {
      case 'COMPLETED':
        paymentStatus = 'completed'
        orderStatus = 'confirmed'
        break
      case 'FAILED':
      case 'INVALID':
        paymentStatus = 'failed'
        break
      default:
        paymentStatus = 'pending'
    }

    // Update order in database and get the order ID
    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update({
        payment_status: paymentStatus,
        status: orderStatus,
        pesapal_payment_method: statusData.payment_method || null,
        pesapal_confirmation_code: statusData.confirmation_code || null,
        updated_at: new Date().toISOString(),
      })
      .eq('pesapal_order_tracking_id', orderTrackingId)
      .select('id')
      .single()

    if (updateError) {
      console.error('Failed to update order:', updateError)
    }

    console.log(`Payment ${paymentStatus} for order tracking ID ${orderTrackingId}`)

    // Send confirmation email for completed payments
    if (paymentStatus === 'completed' && updatedOrder?.id) {
      console.log('Triggering order confirmation email for order:', updatedOrder.id)
      
      try {
        const emailResponse = await fetch(
          `${SUPABASE_URL}/functions/v1/send-order-notification`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({
              orderId: updatedOrder.id,
              newStatus: 'confirmed',
            }),
          }
        )
        
        if (!emailResponse.ok) {
          const errorText = await emailResponse.text()
          console.error('Email notification failed:', errorText)
        } else {
          console.log('Order confirmation email sent successfully')
        }
      } catch (emailError) {
        console.error('Error sending email notification:', emailError)
      }
    }

    // Pesapal expects a specific response format
    return new Response(
      JSON.stringify({
        orderNotificationType,
        orderTrackingId,
        orderMerchantReference,
        status: statusData.payment_status_description,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error processing Pesapal IPN:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

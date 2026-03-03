import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface MpesaSTKPushRequest {
  phone_number: string
  amount: number
  order_id: string
  account_reference: string
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const CONSUMER_KEY = Deno.env.get('MPESA_CONSUMER_KEY')
    const CONSUMER_SECRET = Deno.env.get('MPESA_CONSUMER_SECRET')
    const PASSKEY = Deno.env.get('MPESA_PASSKEY')
    const SHORTCODE = Deno.env.get('MPESA_SHORTCODE')

    if (!CONSUMER_KEY || !CONSUMER_SECRET || !PASSKEY || !SHORTCODE) {
      console.error('Missing M-Pesa credentials')
      return new Response(
        JSON.stringify({ 
          error: 'M-Pesa configuration is incomplete. Please contact support.' 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { phone_number, amount, order_id, account_reference }: MpesaSTKPushRequest = await req.json()

    console.log(`Processing M-Pesa STK Push for order ${order_id}, phone: ${phone_number}, amount: ${amount}`)

    // Format phone number (remove + and ensure it starts with 254)
    let formattedPhone = phone_number.replace(/\s+/g, '').replace('+', '')
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '254' + formattedPhone.substring(1)
    }
    if (!formattedPhone.startsWith('254')) {
      formattedPhone = '254' + formattedPhone
    }

    // Get OAuth token
    const auth = btoa(`${CONSUMER_KEY}:${CONSUMER_SECRET}`)
    const tokenResponse = await fetch(
      'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${auth}`,
        },
      }
    )

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text()
      console.error('Failed to get OAuth token:', errorText)
      return new Response(
        JSON.stringify({ error: 'Failed to authenticate with M-Pesa' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const tokenData = await tokenResponse.json()
    const accessToken = tokenData.access_token

    // Generate timestamp
    const now = new Date()
    const timestamp = now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0')

    // Generate password
    const password = btoa(`${SHORTCODE}${PASSKEY}${timestamp}`)

    // Get callback URL from environment or use default
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
    const callbackUrl = `${SUPABASE_URL}/functions/v1/mpesa-callback`

    // Initiate STK Push
    const stkResponse = await fetch(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          BusinessShortCode: SHORTCODE,
          Password: password,
          Timestamp: timestamp,
          TransactionType: 'CustomerPayBillOnline',
          Amount: Math.ceil(amount),
          PartyA: formattedPhone,
          PartyB: SHORTCODE,
          PhoneNumber: formattedPhone,
          CallBackURL: callbackUrl,
          AccountReference: account_reference,
          TransactionDesc: `Payment for order ${account_reference}`,
        }),
      }
    )

    const stkData = await stkResponse.json()
    console.log('STK Push response:', JSON.stringify(stkData))

    if (stkData.ResponseCode === '0') {
      // Store transaction in database
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      const supabase = createClient(supabaseUrl, supabaseKey)

      const { error: insertError } = await supabase
        .from('mpesa_transactions')
        .insert({
          order_id,
          phone_number: formattedPhone,
          amount,
          checkout_request_id: stkData.CheckoutRequestID,
          merchant_request_id: stkData.MerchantRequestID,
        })

      if (insertError) {
        console.error('Failed to store transaction:', insertError)
      }

      // Update order with checkout request ID
      const { error: updateError } = await supabase
        .from('orders')
        .update({ mpesa_checkout_request_id: stkData.CheckoutRequestID })
        .eq('id', order_id)

      if (updateError) {
        console.error('Failed to update order:', updateError)
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'STK push sent successfully',
          checkout_request_id: stkData.CheckoutRequestID,
          merchant_request_id: stkData.MerchantRequestID,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    } else {
      console.error('STK Push failed:', stkData)
      return new Response(
        JSON.stringify({
          success: false,
          error: stkData.errorMessage || stkData.ResponseDescription || 'Failed to initiate payment',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
  } catch (error) {
    console.error('Error processing M-Pesa request:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

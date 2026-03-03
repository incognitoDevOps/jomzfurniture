import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Use sandbox for testing, production for live
const PESAPAL_BASE_URL = Deno.env.get('PESAPAL_ENV') === 'live' 
  ? 'https://pay.pesapal.com/v3/api'
  : 'https://cybqa.pesapal.com/pesapalv3/api'

interface PesapalOrderRequest {
  orderId: string
  amount: number
  currency?: string
  description: string
  callbackUrl: string
  customerName: string
  customerEmail: string
  customerPhone: string
}

async function getAuthToken(consumerKey: string, consumerSecret: string): Promise<string> {
  console.log('Getting auth token from:', `${PESAPAL_BASE_URL}/Auth/RequestToken`)
  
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
    const error = await response.text()
    console.error('Auth failed:', error)
    throw new Error('Failed to authenticate with Pesapal')
  }

  const data = await response.json()
  console.log('Auth successful, token received')
  return data.token
}

async function registerIPN(token: string, ipnUrl: string): Promise<string> {
  console.log('Registering IPN URL:', ipnUrl)
  
  // First check if IPN is already registered
  try {
    const listResponse = await fetch(`${PESAPAL_BASE_URL}/URLSetup/GetIpnList`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    })

    if (listResponse.ok) {
      const ipnList = await listResponse.json()
      console.log('Existing IPNs:', JSON.stringify(ipnList))
      
      if (Array.isArray(ipnList)) {
        const existingIpn = ipnList.find((ipn: any) => ipn.url === ipnUrl && ipn.ipn_status === 'Active')
        if (existingIpn) {
          console.log('Using existing IPN:', existingIpn.ipn_id)
          return existingIpn.ipn_id
        }
      }
    } else {
      console.log('GetIpnList returned non-OK status, will try to register new IPN')
    }
  } catch (listError) {
    console.log('Error listing IPNs, will try to register new:', listError)
  }

  // Register new IPN
  const registerPayload = {
    url: ipnUrl,
    ipn_notification_type: 'GET',
  }
  console.log('Registering new IPN:', JSON.stringify(registerPayload))

  const response = await fetch(`${PESAPAL_BASE_URL}/URLSetup/RegisterIPN`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(registerPayload),
  })

  const responseText = await response.text()
  console.log('IPN registration response:', responseText)

  if (!response.ok) {
    throw new Error(`Failed to register IPN URL: ${responseText}`)
  }

  try {
    const data = JSON.parse(responseText)
    console.log('IPN registered successfully:', data.ipn_id)
    return data.ipn_id
  } catch {
    throw new Error(`Invalid IPN registration response: ${responseText}`)
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders })
  }

  try {
    const CONSUMER_KEY = Deno.env.get('PESAPAL_CONSUMER_KEY')
    const CONSUMER_SECRET = Deno.env.get('PESAPAL_CONSUMER_SECRET')
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    if (!CONSUMER_KEY || !CONSUMER_SECRET) {
      console.error('Missing Pesapal credentials')
      return new Response(
        JSON.stringify({ error: 'Pesapal configuration is incomplete' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const body = await req.json()
    const orderRequest: PesapalOrderRequest = body
    console.log('Processing Pesapal order:', orderRequest.orderId)
    console.log('Request body:', JSON.stringify(body))

    // Get auth token
    const token = await getAuthToken(CONSUMER_KEY, CONSUMER_SECRET)

    // Register IPN URL
    const ipnUrl = `${SUPABASE_URL}/functions/v1/pesapal-ipn`
    const notificationId = await registerIPN(token, ipnUrl)

    // Generate unique merchant reference
    const merchantReference = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`

    // Parse customer name into first and last name
    const nameParts = (orderRequest.customerName || 'Customer').split(' ')
    const firstName = nameParts[0] || 'Customer'
    const lastName = nameParts.slice(1).join(' ') || 'Customer'

    // Build callback URL - use the origin from the request or default
    const origin = req.headers.get('origin') || 'https://preview.lovableproject.com'
    const callbackUrl = orderRequest.callbackUrl || `${origin}/checkout?payment=callback`

    // Submit order to Pesapal
    const orderPayload = {
      id: merchantReference,
      currency: orderRequest.currency || 'KES',
      amount: orderRequest.amount,
      description: orderRequest.description || 'Order payment',
      callback_url: callbackUrl,
      notification_id: notificationId,
      billing_address: {
        email_address: orderRequest.customerEmail,
        phone_number: orderRequest.customerPhone || '',
        first_name: firstName,
        last_name: lastName,
      },
    }

    console.log('Submitting order to Pesapal:', JSON.stringify(orderPayload))

    const orderResponse = await fetch(`${PESAPAL_BASE_URL}/Transactions/SubmitOrderRequest`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(orderPayload),
    })

    const orderResponseText = await orderResponse.text()
    console.log('Pesapal order response:', orderResponseText)

    let orderData
    try {
      orderData = JSON.parse(orderResponseText)
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid response from Pesapal', details: orderResponseText }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (orderData.error) {
      return new Response(
        JSON.stringify({ error: orderData.error.message || 'Failed to create order' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Store transaction in database
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // Update order with Pesapal tracking ID
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        pesapal_order_tracking_id: orderData.order_tracking_id,
        pesapal_merchant_reference: merchantReference,
      })
      .eq('id', orderRequest.orderId)

    if (updateError) {
      console.error('Failed to update order:', updateError)
    }

    console.log('Order submitted successfully, redirect URL:', orderData.redirect_url)

    return new Response(
      JSON.stringify({
        success: true,
        redirect_url: orderData.redirect_url,
        order_tracking_id: orderData.order_tracking_id,
        merchant_reference: merchantReference,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: unknown) {
    console.error('Error processing Pesapal request:', error)
    const message = error instanceof Error ? error.message : 'Internal server error'
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

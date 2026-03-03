import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.1";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface OrderNotificationRequest {
  orderId: string;
  newStatus: string;
}

const getStatusMessage = (status: string): { subject: string; message: string } => {
  switch (status) {
    case 'pending':
      return {
        subject: 'Order Received - Thank You!',
        message: 'Thank you for your order! We have received your order and will begin processing it shortly. Our team will contact you to arrange delivery details.',
      };
    case 'confirmed':
      return {
        subject: 'Your Order Has Been Confirmed!',
        message: 'Great news! Your order has been confirmed and is being prepared for processing.',
      };
    case 'processing':
      return {
        subject: 'Your Order is Being Processed',
        message: 'Your order is now being processed. We are preparing your items for shipment.',
      };
    case 'shipped':
      return {
        subject: 'Your Order Has Been Shipped!',
        message: 'Exciting news! Your order is on its way. You will receive it soon.',
      };
    case 'delivered':
      return {
        subject: 'Your Order Has Been Delivered!',
        message: 'Your order has been delivered. We hope you love your new furniture!',
      };
    case 'cancelled':
      return {
        subject: 'Your Order Has Been Cancelled',
        message: 'Your order has been cancelled. If you have any questions, please contact us.',
      };
    default:
      return {
        subject: 'Order Status Update',
        message: `Your order status has been updated to: ${status}`,
      };
  }
};

const handler = async (req: Request): Promise<Response> => {
  console.log("Order notification function called");
  
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { orderId, newStatus }: OrderNotificationRequest = await req.json();
    console.log(`Processing notification for order ${orderId} with status ${newStatus}`);

    // Create Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error("Order not found:", orderError);
      throw new Error("Order not found");
    }

    console.log(`Sending email to ${order.email} for order ${order.order_number}`);

    const { subject, message } = getStatusMessage(newStatus);
    
    // Format order items for email
    const itemsList = order.order_items
      .map((item: any) => `• ${item.product_name} (Qty: ${item.quantity}) - KSh ${Number(item.price).toLocaleString()}`)
      .join('<br>');

    // Send email using Resend API directly via fetch
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "ArtisanHome <onboarding@resend.dev>",
        to: [order.email],
        subject: `${subject} - Order #${order.order_number}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #1a1a1a 0%, #333 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
              .header h1 { margin: 0; font-size: 24px; }
              .header .gold { color: #D4AF37; }
              .content { background: #fff; padding: 30px; border: 1px solid #eee; }
              .status-badge { display: inline-block; background: #D4AF37; color: #1a1a1a; padding: 8px 16px; border-radius: 20px; font-weight: 600; margin: 15px 0; }
              .order-info { background: #f8f8f8; padding: 20px; border-radius: 8px; margin: 20px 0; }
              .order-items { margin: 20px 0; }
              .total { font-size: 18px; font-weight: 600; text-align: right; padding-top: 15px; border-top: 2px solid #eee; }
              .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; }
              .btn { display: inline-block; background: #D4AF37; color: #1a1a1a; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: 600; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>ARTISAN<span class="gold">HOME</span></h1>
                <p style="margin: 10px 0 0 0; opacity: 0.9;">Premium Furniture</p>
              </div>
              
              <div class="content">
                <h2 style="margin-top: 0;">Hello ${order.full_name},</h2>
                
                <p>${message}</p>
                
                <div style="text-align: center;">
                  <span class="status-badge">${newStatus.toUpperCase()}</span>
                </div>
                
                <div class="order-info">
                  <p style="margin: 0 0 10px 0;"><strong>Order Number:</strong> ${order.order_number}</p>
                  <p style="margin: 0;"><strong>Delivery Address:</strong> ${order.address}, ${order.city}</p>
                </div>
                
                <div class="order-items">
                  <h3>Order Items:</h3>
                  <p>${itemsList}</p>
                </div>
                
                <div class="total">
                  Total: KSh ${Number(order.total).toLocaleString()}
                </div>
                
                <div style="text-align: center;">
                  <a href="https://khtoasforvvrqcyisvzb.lovable.app/track-order?order=${order.order_number}" class="btn">
                    Track Your Order
                  </a>
                </div>
              </div>
              
              <div class="footer">
                <p>Thank you for shopping with ArtisanHome!</p>
                <p>If you have any questions, please contact our support team.</p>
              </div>
            </div>
          </body>
          </html>
        `,
      }),
    });

    const emailResult = await emailResponse.json();

    console.log("Email sent successfully:", emailResult);

    return new Response(JSON.stringify({ success: true, emailResult }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-order-notification function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);

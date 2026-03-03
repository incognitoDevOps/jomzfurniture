import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.1";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const ADMIN_EMAIL = "brianadem2@gmail.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface OrderWithUrgency {
  id: string;
  order_number: string;
  full_name: string;
  email: string;
  phone: string;
  total: number;
  expected_delivery_date: string;
  status: string;
  created_at: string;
  urgency: 'overdue' | 'critical';
  time_remaining_percent: number;
}

const handler = async (req: Request): Promise<Response> => {
  console.log("Delivery reminder alerts function called");

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch orders with expected delivery dates that are pending/processing/shipped
    const { data: orders, error } = await supabase
      .from('orders')
      .select('*')
      .not('expected_delivery_date', 'is', null)
      .in('status', ['pending', 'confirmed', 'processing', 'shipped'])
      .order('expected_delivery_date', { ascending: true });

    if (error) {
      console.error("Error fetching orders:", error);
      throw error;
    }

    console.log(`Found ${orders?.length || 0} orders with delivery dates`);

    const now = new Date();
    const urgentOrders: OrderWithUrgency[] = [];

    for (const order of orders || []) {
      const expectedDate = new Date(order.expected_delivery_date);
      const createdAt = new Date(order.created_at);
      
      // Calculate total time and remaining time
      const totalTime = expectedDate.getTime() - createdAt.getTime();
      const remainingTime = expectedDate.getTime() - now.getTime();
      
      // Calculate percentage of time remaining
      const timeRemainingPercent = totalTime > 0 ? (remainingTime / totalTime) * 100 : 0;
      
      // Check if snoozed within last hour
      if (order.delivery_snoozed_at) {
        const snoozedAt = new Date(order.delivery_snoozed_at);
        const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        if (snoozedAt > hourAgo) {
          console.log(`Order ${order.order_number} is snoozed, skipping`);
          continue;
        }
      }

      // Alert for orders at 20% remaining time or overdue
      if (timeRemainingPercent <= 20) {
        urgentOrders.push({
          id: order.id,
          order_number: order.order_number,
          full_name: order.full_name,
          email: order.email,
          phone: order.phone,
          total: order.total,
          expected_delivery_date: order.expected_delivery_date,
          status: order.status,
          created_at: order.created_at,
          urgency: timeRemainingPercent <= 0 ? 'overdue' : 'critical',
          time_remaining_percent: Math.max(0, timeRemainingPercent),
        });
      }
    }

    console.log(`Found ${urgentOrders.length} urgent orders to alert`);

    if (urgentOrders.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "No urgent orders found", ordersChecked: orders?.length || 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Build email content
    const overdueOrders = urgentOrders.filter(o => o.urgency === 'overdue');
    const criticalOrders = urgentOrders.filter(o => o.urgency === 'critical');

    const formatOrderRow = (order: OrderWithUrgency) => {
      const expectedDate = new Date(order.expected_delivery_date).toLocaleDateString('en-KE', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      return `
        <tr style="border-bottom: 1px solid #eee;">
          <td style="padding: 12px 8px; font-weight: 600;">${order.order_number}</td>
          <td style="padding: 12px 8px;">${order.full_name}</td>
          <td style="padding: 12px 8px;">${order.phone}</td>
          <td style="padding: 12px 8px;">KSh ${Number(order.total).toLocaleString()}</td>
          <td style="padding: 12px 8px;">${expectedDate}</td>
          <td style="padding: 12px 8px;">
            <span style="background: ${order.urgency === 'overdue' ? '#fee2e2' : '#fef3c7'}; 
                         color: ${order.urgency === 'overdue' ? '#dc2626' : '#d97706'}; 
                         padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600;">
              ${order.urgency === 'overdue' ? 'OVERDUE' : `${Math.round(order.time_remaining_percent)}% left`}
            </span>
          </td>
        </tr>
      `;
    };

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
          .container { max-width: 800px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .header h1 { margin: 0; font-size: 24px; }
          .content { background: #fff; padding: 30px; border: 1px solid #eee; }
          .alert-box { background: #fef2f2; border: 2px solid #fecaca; border-radius: 8px; padding: 20px; margin: 20px 0; }
          .warning-box { background: #fffbeb; border: 2px solid #fed7aa; border-radius: 8px; padding: 20px; margin: 20px 0; }
          table { width: 100%; border-collapse: collapse; margin: 15px 0; }
          th { background: #f8f8f8; padding: 12px 8px; text-align: left; font-size: 12px; text-transform: uppercase; color: #666; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⚠️ Delivery Alert</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Orders requiring immediate attention</p>
          </div>
          
          <div class="content">
            <p>Hello Admin,</p>
            <p>The following orders require your immediate attention:</p>
            
            ${overdueOrders.length > 0 ? `
              <div class="alert-box">
                <h3 style="margin: 0 0 15px 0; color: #dc2626;">🚨 Overdue Orders (${overdueOrders.length})</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Phone</th>
                      <th>Total</th>
                      <th>Due Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${overdueOrders.map(formatOrderRow).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}
            
            ${criticalOrders.length > 0 ? `
              <div class="warning-box">
                <h3 style="margin: 0 0 15px 0; color: #d97706;">⏰ Critical Orders - 20% Time Remaining (${criticalOrders.length})</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Phone</th>
                      <th>Total</th>
                      <th>Due Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${criticalOrders.map(formatOrderRow).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}
            
            <p style="margin-top: 30px;">Please take action on these orders to ensure customer satisfaction.</p>
          </div>
          
          <div class="footer">
            <p>This is an automated alert from ArtisanHome</p>
            <p>Generated at ${new Date().toLocaleString('en-KE')}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email to admin
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "ArtisanHome Alerts <onboarding@resend.dev>",
        to: [ADMIN_EMAIL],
        subject: `🚨 Delivery Alert: ${overdueOrders.length} overdue, ${criticalOrders.length} critical orders`,
        html: emailHtml,
      }),
    });

    const emailResult = await emailResponse.json();
    console.log("Admin alert email sent:", emailResult);

    return new Response(
      JSON.stringify({
        success: true,
        overdueCount: overdueOrders.length,
        criticalCount: criticalOrders.length,
        emailResult,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in delivery-reminder-alerts function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);

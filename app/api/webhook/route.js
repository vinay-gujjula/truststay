import { NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function POST(request) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing stripe-signature header' },
        { status: 400 }
      );
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    // Handle events
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const email = session.customer_email || session.customer_details?.email;
        console.log(`✅ New subscriber: ${email}`);
        // TODO: Save subscriber to database here (Supabase)
        // e.g., await supabase.from('subscribers').insert({ email, stripe_customer_id: session.customer, status: 'active' })
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        console.log(`❌ Subscription ended: ${subscription.id}`);
        // TODO: Update subscriber status in database here
        // e.g., await supabase.from('subscribers').update({ status: 'cancelled' }).eq('stripe_subscription_id', subscription.id)
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        console.log(
          `⚠️ Payment failed for customer: ${invoice.customer}`
        );
        // TODO: Update subscriber status and send notification
        // e.g., await supabase.from('subscribers').update({ status: 'payment_failed' }).eq('stripe_customer_id', invoice.customer)
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object;
        if (invoice.billing_reason === 'subscription_cycle') {
          console.log(
            `🔄 Subscription renewed for customer: ${invoice.customer}`
          );
          // TODO: Log renewal in database
          // e.g., await supabase.from('payments').insert({ stripe_customer_id: invoice.customer, amount: invoice.amount_paid, type: 'renewal' })
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}

// Disable body parsing for webhook signature verification
export const config = {
  api: {
    bodyParser: false,
  },
};

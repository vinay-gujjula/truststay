// Stripe checkout — temporarily disabled (free tier only)
import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { message: 'Payments are temporarily disabled. Enjoy free access!' },
    { status: 200 }
  );
}

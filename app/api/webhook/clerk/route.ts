// File: app/api/webhook/clerk/route.ts
import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { WebhookEvent } from '@clerk/nextjs/server';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error('Production Error: CLERK_WEBHOOK_SECRET is not set');
    return new Response('Configuration Error', { status: 500 });
  }

  // Verify headers
  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Missing svix headers', { status: 400 });
  }

  // Read the raw request body so Svix HMAC verification matches exact bytes
  const rawBody = await req.text();

  let evt: WebhookEvent;
  try {
    const wh = new Webhook(WEBHOOK_SECRET);
    evt = wh.verify(rawBody, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error('Error verifying Clerk webhook:', err);
    return new Response('Error verifying webhook', { status: 400 });
  }

  const eventType = evt.type;

  if (eventType === 'user.created' || eventType === 'user.updated') {
    const { id, email_addresses, image_url, first_name, last_name } = evt.data;

    try {
      const email = email_addresses?.[0]?.email_address;
      if (!email) {
        return new Response('No email address found', { status: 400 });
      }

      const name = `${first_name || ''} ${last_name || ''}`.trim();

      await db.user.upsert({
        where: { id },
        create: {
          id,
          email,
          name,
          image: image_url,
        },
        update: {
          email,
          name,
          image: image_url,
        },
      });

      // Default to the FREE plan if no subscription exists yet
      await db.subscription.upsert({
        where: { userId: id },
        update: {},
        create: {
          userId: id,
          status: 'active',
          planId: 'FREE',
          stripeSubscriptionId: null,
          currentPeriodStart: new Date(),
          currentPeriodEnd: null,
          cancelAtPeriodEnd: false,
        },
      });

      return new Response('User synchronized', { status: 200 });
    } catch (error) {
      console.error('Clerk webhook database error:', error);
      return new Response('Database error', { status: 500 });
    }
  }

  return new Response('Webhook processed', { status: 200 });
}

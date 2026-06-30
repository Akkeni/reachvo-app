import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth } from '@/lib/middleware/auth.middleware';
import { CrmModel } from '@/backend/models/crm.model';

const contactSchema = z.object({
  firstName: z.string().min(1, 'First Name is required'),
  lastName: z.string().min(1, 'Last Name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  company: z.string().optional(),
  title: z.string().optional(),
  location: z.string().optional(),
  linkedin: z.string().optional(),
  twitter: z.string().optional(),
  website: z.string().optional(),
  source: z.string().min(1, 'Source is required'),
  notes: z.string().optional(),
  score: z.number().min(0).max(100).default(50),
  tags: z.array(z.string()).default([]),
});

export const POST = withAuth(async (request, context) => {
  const { workspaceId, userId } = context;

  try {
    const body = await request.json();
    const parsed = contactSchema.parse(body);
    const contact = await CrmModel.createSingleContact(workspaceId, userId, parsed);
    return NextResponse.json({ success: true, data: contact });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: error.issues }, { status: 400 });
    }
    console.error('Error creating contact:', error);
    return NextResponse.json({ success: false, error: 'Failed to create contact' }, { status: 500 });
  }
});

export const GET = withAuth(async (request, context) => {
  const { workspaceId } = context;
  const url = new URL(request.url);
  const search = url.searchParams.get('search') || undefined;

  try {
    const mapped = await CrmModel.getContacts(workspaceId, search);
    return NextResponse.json({ success: true, data: mapped });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch contacts' }, { status: 500 });
  }
});

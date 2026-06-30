import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CrmModel } from '@/backend/models/crm.model';

const CreateListSchema = z.object({
  name: z.string().min(1).max(150),
  source: z.string().min(1).max(100),
  sourceUrl: z.string().optional().nullable(),
  contacts: z.array(z.object({
    name: z.string().min(1),
    email: z.string().email().optional().nullable(),
    company: z.string().optional().nullable(),
    title: z.string().optional().nullable(),
    linkedinUrl: z.string().optional().nullable(),
  }))
});

export class CrmController {
  static async createContactList(workspaceId: string, userId: string, payload: unknown) {
    const parsed = CreateListSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      const result = await CrmModel.createContactList({
        workspaceId,
        userId,
        name: parsed.data.name,
        contacts: parsed.data.contacts
      });

      return NextResponse.json({ success: true, data: result });
    } catch (error: any) {
      console.error("Error creating contact list:", error);
      return NextResponse.json({ success: false, error: "Failed to create contact list" }, { status: 500 });
    }
  }

  static async getContactLists(workspaceId: string, userId: string) {
    try {
      const lists = await CrmModel.getContactLists(workspaceId, userId);
      return NextResponse.json({ success: true, data: lists });
    } catch (error: any) {
      console.error("Error fetching contact lists:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch contact lists" }, { status: 500 });
    }
  }

  static async getContactListContacts(workspaceId: string, listId: string) {
    try {
      const contacts = await CrmModel.getContactListContacts(workspaceId, listId);
      return NextResponse.json({ success: true, data: contacts });
    } catch (error: any) {
      console.error("Error fetching list contacts:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch list contacts" }, { status: 500 });
    }
  }
}

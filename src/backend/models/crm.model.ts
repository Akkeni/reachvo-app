import { prisma } from '@/lib/prisma';
import { randomBytes } from 'crypto';

export interface ContactInput {
  name: string;
  email?: string | null;
  company?: string | null;
  title?: string | null;
  linkedinUrl?: string | null;
}

export class CrmModel {
  static async createContactList(params: {
    workspaceId: string;
    userId: string;
    name: string;
    contacts: ContactInput[];
  }) {
    const { workspaceId, userId, name, contacts } = params;

    return prisma.$transaction(async (tx) => {
      // 1. Create the ContactList
      const list = await tx.contactList.create({
        data: {
          workspaceId,
          userId,
          name,
        }
      });

      const inputLinkedinUrls = contacts.map(c => c.linkedinUrl).filter(Boolean) as string[];
      const inputEmails = contacts.map(c => c.email).filter(Boolean) as string[];

      const nameCompanyConditions = contacts
        .filter(c => c.company && c.name)
        .map(c => {
          const parts = c.name.trim().split(/\s+/);
          const firstName = parts[0] || "Prospect";
          const lastName = parts.slice(1).join(" ") || "";
          return {
            firstName: { equals: firstName, mode: 'insensitive' as const },
            lastName: { equals: lastName, mode: 'insensitive' as const },
            company: { equals: c.company!, mode: 'insensitive' as const }
          };
        });

      // Bulk fetch potential existing contacts
      const existingContacts = await tx.contact.findMany({
        where: {
          workspaceId,
          deletedAt: null,
          OR: [
            ...(inputLinkedinUrls.length > 0 ? [{ linkedinUrl: { in: inputLinkedinUrls } }] : []),
            ...(inputEmails.length > 0 ? [
              { workEmail: { in: inputEmails } },
              { enrichedEmail: { in: inputEmails } },
              { homeEmail: { in: inputEmails } }
            ] : []),
            ...nameCompanyConditions
          ]
        }
      });

      // Helper function to match in-memory
      const findExistingMatch = (c: ContactInput, firstName: string, lastName: string) => {
        if (c.linkedinUrl) {
          const match = existingContacts.find(ec => ec.linkedinUrl === c.linkedinUrl);
          if (match) return match;
        }
        if (c.email) {
          const match = existingContacts.find(ec => 
            ec.workEmail === c.email || ec.enrichedEmail === c.email || ec.homeEmail === c.email
          );
          if (match) return match;
        }
        if (c.company) {
          const match = existingContacts.find(ec => 
            ec.firstName.toLowerCase() === firstName.toLowerCase() &&
            (ec.lastName || '').toLowerCase() === lastName.toLowerCase() &&
            (ec.company || '').toLowerCase() === c.company!.toLowerCase()
          );
          if (match) return match;
        }
        return null;
      };

      const newContactsData: any[] = [];
      const updatePromises: Promise<any>[] = [];
      const resolvedList: { id: string; name: string; email?: string; company: string; title: string; index: number }[] = [];

      contacts.forEach((c, index) => {
        const parts = c.name.trim().split(/\s+/);
        const firstName = parts[0] || "Prospect";
        const lastName = parts.slice(1).join(" ") || "";

        const existing = findExistingMatch(c, firstName, lastName);

        if (existing) {
          const updatePromise = tx.contact.update({
            where: { id: existing.id },
            data: {
              firstName: firstName || existing.firstName,
              lastName: lastName || existing.lastName,
              workEmail: c.email || existing.workEmail,
              company: c.company || existing.company,
              title: c.title || existing.title,
              linkedinUrl: c.linkedinUrl || existing.linkedinUrl,
            }
          });
          updatePromises.push(updatePromise);
          resolvedList.push({
            id: existing.id,
            name: `${firstName} ${lastName}`.trim(),
            email: c.email || undefined,
            company: c.company || 'Unknown',
            title: c.title || 'Prospect',
            index
          });
        } else {
          // Pre-generate CUID-style ID (c + 24 characters)
          const generatedId = 'c' + randomBytes(12).toString('hex');
          newContactsData.push({
            id: generatedId,
            workspaceId,
            userId,
            firstName,
            lastName,
            workEmail: c.email || null,
            company: c.company || null,
            title: c.title || null,
            linkedinUrl: c.linkedinUrl || null,
            isImported: true,
          });
          resolvedList.push({
            id: generatedId,
            name: `${firstName} ${lastName}`.trim(),
            email: c.email || undefined,
            company: c.company || 'Unknown',
            title: c.title || 'Prospect',
            index
          });
        }
      });

      // Execute bulk creation in a single query
      if (newContactsData.length > 0) {
        await tx.contact.createMany({
          data: newContactsData,
          skipDuplicates: true
        });
      }

      // Execute updates in parallel (only runs for existing contact duplicates)
      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
      }

      // Sort resolved list by index to match original order
      resolvedList.sort((a, b) => a.index - b.index);

      const contactIds = resolvedList.map(r => r.id);
      const resolvedContacts = resolvedList.map(r => ({
        id: r.id,
        name: r.name,
        email: r.email,
        company: r.company,
        title: r.title
      }));

      // Bulk link contacts to list using createMany
      if (contactIds.length > 0) {
        await tx.contactListContact.createMany({
          data: contactIds.map(contactId => ({
            workspaceId,
            contactListId: list.id,
            contactId,
          })),
          skipDuplicates: true
        });
      }

      return {
        list,
        contactIds,
        contacts: resolvedContacts
      };
    }, {
      maxWait: 10000,
      timeout: 30000,
    });
  }

  static async upsertLinkedInContact(params: {
    workspaceId: string;
    userId: string;
    contactData: {
      firstName: string;
      lastName?: string | null;
      linkedinUrl: string;
      headline?: string | null;
      avatarUrl?: string | null;
      unipileProviderId?: string | null;
      linkedinConnectionStatus?: string | null;
      isImported?: boolean;
    };
  }) {
    const { workspaceId, userId, contactData } = params;

    const existingContact = await prisma.contact.findFirst({
      where: {
        workspaceId,
        linkedinUrl: contactData.linkedinUrl,
        deletedAt: null,
      }
    });

    if (existingContact) {
      return prisma.contact.update({
        where: { id: existingContact.id },
        data: {
          firstName: contactData.firstName || existingContact.firstName,
          lastName: contactData.lastName !== undefined ? contactData.lastName : existingContact.lastName,
          headline: contactData.headline !== undefined ? contactData.headline : existingContact.headline,
          avatarUrl: contactData.avatarUrl !== undefined ? contactData.avatarUrl : existingContact.avatarUrl,
          unipileProviderId: contactData.unipileProviderId !== undefined ? contactData.unipileProviderId : existingContact.unipileProviderId,
          linkedinConnectionStatus: contactData.linkedinConnectionStatus || existingContact.linkedinConnectionStatus,
          isImported: contactData.isImported !== undefined ? contactData.isImported : existingContact.isImported,
        }
      });
    } else {
      return prisma.contact.create({
        data: {
          workspaceId,
          userId,
          firstName: contactData.firstName,
          lastName: contactData.lastName || null,
          linkedinUrl: contactData.linkedinUrl,
          headline: contactData.headline || null,
          avatarUrl: contactData.avatarUrl || null,
          unipileProviderId: contactData.unipileProviderId || null,
          linkedinConnectionStatus: contactData.linkedinConnectionStatus || 'not_connected',
          isImported: contactData.isImported ?? true,
        }
      });
    }
  }

  static async resolveContactList(params: {
    workspaceId: string;
    userId: string;
    newListName: string;
  }) {
    const { workspaceId, userId, newListName } = params;
    const existing = await prisma.contactList.findFirst({
      where: { workspaceId, name: newListName }
    });
    if (existing) return existing.id;

    const created = await prisma.contactList.create({
      data: { workspaceId, userId, name: newListName }
    });
    return created.id;
  }

  static async linkContactToLists(params: {
    workspaceId: string;
    contactId: string;
    listIds: string[];
  }) {
    const { workspaceId, contactId, listIds } = params;
    for (const listId of listIds) {
      try {
        await prisma.contactListContact.upsert({
          where: {
            contactListId_contactId: {
              contactListId: listId,
              contactId
            }
          },
          create: {
            workspaceId,
            contactListId: listId,
            contactId
          },
          update: {}
        });
      } catch (listErr: any) {
        console.error(`Error linking contact ${contactId} to list ${listId}:`, listErr.message);
      }
    }
  }

  static async getContactLists(workspaceId: string, userId: string) {
    return prisma.contactList.findMany({
      where: { workspaceId, userId },
      include: {
        _count: {
          select: { contacts: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  static async getContactListContacts(workspaceId: string, listId: string) {
    const relations = await prisma.contactListContact.findMany({
      where: { workspaceId, contactListId: listId, contact: { deletedAt: null } },
      include: { contact: true }
    });
    return relations.map(r => r.contact);
  }

  /**
   * Bulk upsert LinkedIn contacts in a single transaction.
   * - One findMany to fetch all existing contacts by linkedinUrl (1 query)
   * - One createMany for new contacts (1 query), IDs auto-generated by Postgres
   * - One findMany to retrieve the newly created IDs (1 query)
   * - Parallel updates for existing contacts that need refreshing
   *
   * Returns an array of { linkedinUrl, contactId, isNew } pairs in input order.
   */
  static async bulkUpsertLinkedInContacts(params: {
    workspaceId: string;
    userId: string;
    contacts: Array<{
      firstName: string;
      lastName?: string | null;
      linkedinUrl: string;
      headline?: string | null;
      avatarUrl?: string | null;
      unipileProviderId?: string | null;
      linkedinConnectionStatus?: string | null;
    }>;
  }): Promise<Array<{ linkedinUrl: string; contactId: string; isNew: boolean }>> {
    const { workspaceId, userId, contacts } = params;
    if (contacts.length === 0) return [];

    const linkedinUrls = contacts.map(c => c.linkedinUrl);

    // 1. Single query to find all existing contacts
    const existingContacts = await prisma.contact.findMany({
      where: { workspaceId, linkedinUrl: { in: linkedinUrls }, deletedAt: null },
      select: { id: true, linkedinUrl: true }
    });

    const existingMap = new Map<string, string>(); // url -> id
    for (const ec of existingContacts) {
      if (ec.linkedinUrl) existingMap.set(ec.linkedinUrl, ec.id);
    }

    const newContacts = contacts.filter(c => !existingMap.has(c.linkedinUrl));
    const existingToUpdate = contacts.filter(c => existingMap.has(c.linkedinUrl));

    // 2. Bulk create new contacts (Prisma generates CUID for each)
    if (newContacts.length > 0) {
      await prisma.contact.createMany({
        data: newContacts.map(c => ({
          workspaceId,
          userId,
          firstName: c.firstName,
          lastName: c.lastName || null,
          linkedinUrl: c.linkedinUrl,
          headline: c.headline || null,
          avatarUrl: c.avatarUrl || null,
          unipileProviderId: c.unipileProviderId || null,
          linkedinConnectionStatus: c.linkedinConnectionStatus || 'not_connected',
          isImported: true,
        })),
        skipDuplicates: true
      });

      // 3. Fetch the newly created IDs in a single query
      const created = await prisma.contact.findMany({
        where: { workspaceId, linkedinUrl: { in: newContacts.map(c => c.linkedinUrl) }, deletedAt: null },
        select: { id: true, linkedinUrl: true }
      });
      for (const row of created) {
        if (row.linkedinUrl) existingMap.set(row.linkedinUrl, row.id);
      }
    }

    // 4. Parallel updates for existing contacts (idempotent)
    if (existingToUpdate.length > 0) {
      await Promise.all(
        existingToUpdate.map(c =>
          prisma.contact.update({
            where: { id: existingMap.get(c.linkedinUrl)! },
            data: {
              firstName: c.firstName,
              lastName: c.lastName,
              headline: c.headline,
              avatarUrl: c.avatarUrl,
              unipileProviderId: c.unipileProviderId,
              linkedinConnectionStatus: c.linkedinConnectionStatus || 'not_connected',
              isImported: true,
            }
          })
        )
      );
    }

    return contacts.map(c => ({
      linkedinUrl: c.linkedinUrl,
      contactId: existingMap.get(c.linkedinUrl)!,
      isNew: !existingToUpdate.find(e => e.linkedinUrl === c.linkedinUrl)
    }));
  }

  /**
   * Bulk link a set of contactIds to a set of listIds using a single createMany.
   */
  static async bulkLinkContactsToLists(params: {
    workspaceId: string;
    contactIds: string[];
    listIds: string[];
  }) {
    const { workspaceId, contactIds, listIds } = params;
    if (contactIds.length === 0 || listIds.length === 0) return;

    const rows: { workspaceId: string; contactListId: string; contactId: string }[] = [];
    for (const listId of listIds) {
      for (const contactId of contactIds) {
        rows.push({ workspaceId, contactListId: listId, contactId });
      }
    }

    await prisma.contactListContact.createMany({ data: rows, skipDuplicates: true });
  }

  static async createSingleContact(workspaceId: string, userId: string, data: any) {
    return prisma.$transaction(async (tx) => {
      // 1. Create or Find all contact tags
      const tagPromises = (data.tags || []).map(async (tagName: string) => {
        const tag = await tx.contactTag.upsert({
          where: {
            workspaceId_name: {
              workspaceId,
              name: tagName,
            },
          },
          update: {},
          create: {
            workspaceId,
            name: tagName,
          },
        });
        return tag;
      });

      const tags = await Promise.all(tagPromises);

      // 2. Create the Contact
      const newContact = await tx.contact.create({
        data: {
          workspaceId,
          userId,
          firstName: data.firstName,
          lastName: data.lastName,
          workEmail: data.email,
          primaryPhoneNumber: data.phone || null,
          company: data.company || null,
          title: data.title || null,
          location: data.location || null,
          linkedinUrl: data.linkedin || null,
          customData: {
            twitter: data.twitter || null,
            website: data.website || null,
            source: data.source,
            notes: data.notes || null,
            score: data.score,
          },
          status: 'active',
        },
      });

      // 3. Map tags to contact
      if (tags.length > 0) {
        await tx.contactTagMapping.createMany({
          data: tags.map((t) => ({
            workspaceId,
            contactId: newContact.id,
            tagId: t.id,
          })),
        });
      }

      return newContact;
    });
  }

  static async getContacts(workspaceId: string, search?: string) {
    const list = await prisma.contact.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...(search ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { company: { contains: search, mode: 'insensitive' } },
            { workEmail: { contains: search, mode: 'insensitive' } },
            { title: { contains: search, mode: 'insensitive' } },
          ]
        } : {})
      },
      include: {
        campaignContacts: {
          include: {
            campaign: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return list.map((c) => {
      const initials = `${c.firstName.charAt(0)}${c.lastName ? c.lastName.charAt(0) : ''}`.toUpperCase();
      const custom = (c.customData as any) || {};
      const score = typeof custom.score === 'number' ? custom.score : 50;
      
      return {
        id: c.id,
        name: `${c.firstName} ${c.lastName || ''}`.trim(),
        initials,
        title: c.title || 'Prospect',
        company: c.company || 'Unknown',
        email: c.workEmail || '',
        phone: c.primaryPhoneNumber || '',
        location: c.location || '',
        linkedinUrl: c.linkedinUrl || '',
        linkedinStatus: c.linkedinConnectionStatus || 'not_connected',
        leadScore: score,
        hot: score >= 80,
        campaigns: c.campaignContacts.length > 0 ? `${c.campaignContacts.length} active` : '0 active',
        lastActivity: 'Active',
      };
    });
  }
}

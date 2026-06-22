import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CreatorService } from '@/backend/services/creator.service';
import fs from 'fs/promises';
import path from 'path';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

const CreatorSchema = z.object({
  linkedinUrl: z.string().url(),
  name: z.string().max(100),
  category: z.string().optional(),
});

const SeedRequestSchema = z.union([
  z.object({
    creators: z.array(CreatorSchema),
  }),
  z.object({
    csv: z.string(),
  }),
  z.object({
    filePath: z.string(),
  }),
  z.array(CreatorSchema),
]);

function parseAndNormalizeCSV(csvText: string): Array<{ name: string; linkedinUrl: string; category?: string }> {
  const lines = csvText.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().replace(/[\s_-]+/g, ''));
  
  const urlIdx = headers.findIndex(h => h.includes('linkedin') || h === 'url' || h.includes('profileurl') || h.includes('link'));
  const nameIdx = headers.findIndex(h => h.includes('name') || h === 'label' || h === 'creator');
  const categoryIdx = headers.findIndex(h => h.includes('category') || h.includes('role') || h.includes('type'));

  if (urlIdx === -1 || nameIdx === -1) {
    throw new Error('CSV must contain LinkedIn Profile URL and Name columns.');
  }

  const creators: Array<{ name: string; linkedinUrl: string; category?: string }> = [];

  for (let i = 1; i < lines.length; i++) {
    const columns = parseCSVLine(lines[i]);
    const rawUrl = columns[urlIdx];
    const rawName = columns[nameIdx];
    const rawCategory = categoryIdx !== -1 ? columns[categoryIdx] : undefined;

    if (rawUrl && rawName) {
      creators.push({
        linkedinUrl: rawUrl.replace(/^"|"$/g, '').trim(),
        name: rawName.replace(/^"|"$/g, '').trim(),
        category: rawCategory ? rawCategory.replace(/^"|"$/g, '').trim() : undefined,
      });
    }
  }

  return creators;
}

export class CreatorController {
  static async handleSeedRequest(workspaceId: string, payload: unknown) {
    const result = SeedRequestSchema.safeParse(payload);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    let creatorsList: Array<{ linkedinUrl: string; name: string; category?: string }> = [];

    try {
      const parsed = result.data;
      if (Array.isArray(parsed)) {
        creatorsList = parsed;
      } else if ('creators' in parsed) {
        creatorsList = parsed.creators;
      } else if ('csv' in parsed) {
        creatorsList = parseAndNormalizeCSV(parsed.csv);
      } else if ('filePath' in parsed) {
        // Sanitize and validate the path to prevent directory traversal
        if (parsed.filePath.includes('..')) {
          throw new Error('Access denied: Path traversal detected.');
        }
        const cleanPath = path.normalize(parsed.filePath).replace(/^(\.\.[\/\\])+/, '');
        const resolvedPath = path.resolve(process.cwd(), cleanPath);
        const workspacePath = path.resolve(process.cwd());
        if (!resolvedPath.toLowerCase().startsWith(workspacePath.toLowerCase())) {
          throw new Error('Access denied: File path must be within the project workspace.');
        }
        const fileContent = await fs.readFile(resolvedPath, 'utf-8');
        creatorsList = parseAndNormalizeCSV(fileContent);
      }

      const validatedCreators = z.array(CreatorSchema).max(500).safeParse(creatorsList);
      if (!validatedCreators.success) {
        return NextResponse.json({ error: validatedCreators.error }, { status: 400 });
      }

      const data = await CreatorService.seedCreators({
        workspaceId,
        creators: validatedCreators.data,
      });
      return NextResponse.json(data);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error seeding creators:', sanitizeLogErrorMessage(errMsg));
      
      // Return 400/403 for access validation errors, otherwise 500
      if (errMsg.includes('Access denied')) {
        return NextResponse.json({ error: errMsg }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Failed to seed creators' },
        { status: 500 }
      );
    }
  }
}

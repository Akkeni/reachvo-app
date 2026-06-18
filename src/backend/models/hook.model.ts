import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export class HookModel {
  static async createGeneration(params: {
    workspaceId: string;
    topic: string;
    targetAudience: string;
    tone: string;
    framework: string;
    generatedHooks: { hook: string; engagement_prediction: number }[];
  }) {
    const { workspaceId, topic, targetAudience, tone, framework, generatedHooks } = params;

    // Use a transaction to create the HookGeneration log and increment the HookAnalytics count atomically
    return prisma.$transaction(async (tx) => {
      const gen = await tx.hookGeneration.create({
        data: {
          workspaceId,
          topic,
          targetAudience,
          tone,
          framework,
          generatedHooks: generatedHooks as unknown as Prisma.InputJsonValue,
        },
      });

      // Increment analytics generated count
      await tx.hookAnalytics.upsert({
        where: { workspaceId },
        create: {
          workspaceId,
          hooksGenerated: 5, // We always generate exactly 5 hooks
        },
        update: {
          hooksGenerated: {
            increment: 5,
          },
        },
      });

      return gen;
    });
  }

  static async selectHook(workspaceId: string, generationId: string, hookText: string) {
    return prisma.$transaction(async (tx) => {
      // Fetch generation log to confirm ownership and see if it was already copied
      const gen = await tx.hookGeneration.findFirst({
        where: { id: generationId, workspaceId },
      });

      if (!gen) {
        throw new Error('Hook generation log not found or access denied');
      }

      const wasAlreadyCopied = !!gen.selectedHook;

      // Update generation log
      const updatedGen = await tx.hookGeneration.update({
        where: { id: generationId },
        data: {
          selectedHook: hookText,
          copiedAt: new Date(),
        },
      });

      // Only increment hooksCopied analytics if this is the first time selection is made
      if (!wasAlreadyCopied) {
        await tx.hookAnalytics.upsert({
          where: { workspaceId },
          create: {
            workspaceId,
            hooksCopied: 1,
          },
          update: {
            hooksCopied: {
              increment: 1,
            },
          },
        });
      }

      return updatedGen;
    });
  }

  static async logFeedback(params: {
    workspaceId: string;
    generationId: string;
    hookText: string;
    rating: 'good' | 'bad';
  }) {
    const { workspaceId, generationId, hookText, rating } = params;

    return prisma.$transaction(async (tx) => {
      const gen = await tx.hookGeneration.findFirst({
        where: { id: generationId, workspaceId },
      });

      if (!gen) {
        throw new Error('Hook generation log not found or access denied');
      }

      // Update the feedback JSON object
      const currentFeedback = (gen.feedback || {}) as Record<string, 'good' | 'bad'>;
      const previousRating = currentFeedback[hookText];
      
      if (previousRating === rating) {
        return gen; // No change needed
      }

      currentFeedback[hookText] = rating;

      const updatedGen = await tx.hookGeneration.update({
        where: { id: generationId },
        data: {
          feedback: currentFeedback as unknown as Prisma.InputJsonValue,
        },
      });

      // Update likes/dislikes analytics
      const likeDiff = rating === 'good' ? 1 : (previousRating === 'good' ? -1 : 0);
      const dislikeDiff = rating === 'bad' ? 1 : (previousRating === 'bad' ? -1 : 0);

      await tx.hookAnalytics.upsert({
        where: { workspaceId },
        create: {
          workspaceId,
          hooksLiked: rating === 'good' ? 1 : 0,
          hooksDisliked: rating === 'bad' ? 1 : 0,
        },
        update: {
          hooksLiked: {
            increment: likeDiff,
          },
          hooksDisliked: {
            increment: dislikeDiff,
          },
        },
      });

      return updatedGen;
    });
  }

  static async getAnalytics(workspaceId: string) {
    const stats = await prisma.hookAnalytics.findUnique({
      where: { workspaceId },
    });

    if (!stats) {
      return {
        hooksGenerated: 0,
        hooksCopied: 0,
        hooksRegenerated: 0,
        hooksLiked: 0,
        hooksDisliked: 0,
        copyRate: 0.0,
      };
    }

    const copyRate = stats.hooksGenerated > 0 
      ? Number((stats.hooksCopied / stats.hooksGenerated).toFixed(4)) 
      : 0.0;

    return {
      ...stats,
      copyRate,
    };
  }

  static async listGenerations(workspaceId: string, limit = 20) {
    return prisma.hookGeneration.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}

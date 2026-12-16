import { ApiError } from '@/lib/api/errors';
import { prisma } from '@/lib/db';

export async function validateUploadTags(tagIds?: string[], userId?: string) {
  if (!tagIds?.length) return [];
  if (!userId) throw new ApiError(2002);

  const tags = await prisma.tag.findMany({
    where: {
      id: { in: tagIds },
    },
    select: { id: true },
  });

  if (tags.length !== tagIds.length) throw new ApiError(1032);

  return tags;
}

function tagColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  let color = '#';
  for (let i = 0; i < 3; i++) color += ((hash >> (i * 8)) & 0xff).toString(16).padStart(2, '0');
  return color;
}

export async function resolveUploadTagNames(names?: string[], userId?: string) {
  if (!names?.length) return [];
  if (!userId) throw new ApiError(2002);

  const tags: { id: string }[] = [];
  for (const name of names) {
    const existing = await prisma.tag.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });
    tags.push(
      existing ??
        (await prisma.tag.create({
          data: { name, color: tagColor(name), userId },
          select: { id: true },
        })),
    );
  }

  return tags;
}

export async function uploadTags(tagIds?: string[], tagNames?: string[], userId?: string) {
  const all = [
    ...(await validateUploadTags(tagIds, userId)),
    ...(await resolveUploadTagNames(tagNames, userId)),
  ];
  const unique = [...new Map(all.map((tag) => [tag.id, tag])).values()];
  const hidden = unique.length
    ? (await prisma.tag.count({ where: { id: { in: unique.map((tag) => tag.id) }, hidden: true } })) > 0
    : false;

  return { tags: unique, hidden };
}

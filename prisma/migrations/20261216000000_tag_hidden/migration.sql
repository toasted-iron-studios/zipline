-- AlterTable: tags can hide their files from file lists
ALTER TABLE "public"."Tag" ADD COLUMN "hidden" BOOLEAN NOT NULL DEFAULT false;

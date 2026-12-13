# Lab 6: Reflection

## Lab 6

1. Why does addVote not read the count, add one, then write it?

>That would result in a read-modify-write race condition: two concurrent requests accessing the same resource, saving it, and writing a change. Prisma's `upsert` with `increment` handles concurrent requests one after the other without race conditions.

1. After git clone on a new computer, which commands create the database and fill it, and in which order?

> Migrations depend on the database to be running. Seeding requires the tables to be created.
```bash
npm install
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run reset-data   
```

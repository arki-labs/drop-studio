/**
 * Aggregate Drizzle schema. `drizzle-kit generate` reads this file; features
 * export their tables and enums here.
 */
export * from './auth/schema';
export * from './features/_schema';
export * from './features/catalog/schema';
export * from './features/studio/schema';

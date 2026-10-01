import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Leads from the public /synergy/quote wizard on the marketing site.
 *
 * The row is created by the web app via the anon key (RLS allows INSERT
 * only); the backoffice reads and mutates through service_role. See
 * supabase/48_synergy_quotes.sql for the migration.
 */
export const synergyQuoteStatusEnum = pgEnum("synergy_quote_status", [
  "new",
  "reviewing",
  "proposed",
  "won",
  "lost",
  "spam",
]);

export const synergyQuotes = pgTable(
  "synergy_quotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    locale: text("locale").notNull().default("pt"),
    objective: text("objective").notNull(),
    pax: integer("pax").notNull(),
    duration: text("duration").notNull(),
    whenWindow: text("when_window").notNull(),
    preference: text("preference").notNull(),
    budget: text("budget").notNull(),

    recommendedFormats: text("recommended_formats")
      .array()
      .notNull()
      .default([] as unknown as string[]),
    estimatedTotalMin: integer("estimated_total_min"),
    estimatedTotalMax: integer("estimated_total_max"),

    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    company: text("company"),
    notes: text("notes"),

    status: synergyQuoteStatusEnum("status").notNull().default("new"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewerNotes: text("reviewer_notes"),

    userAgent: text("user_agent"),
    referer: text("referer"),
  },
  (t) => [
    index("synergy_quotes_status_idx").on(t.status, t.createdAt),
    index("synergy_quotes_created_idx").on(t.createdAt),
  ],
);

export type SynergyQuote = typeof synergyQuotes.$inferSelect;
export type NewSynergyQuote = typeof synergyQuotes.$inferInsert;
export type SynergyQuoteStatus = (typeof synergyQuoteStatusEnum.enumValues)[number];

CREATE TABLE "class_advisors" (
	"class_group" text PRIMARY KEY NOT NULL,
	"teacher_id" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "class_advisors" ADD CONSTRAINT "class_advisors_teacher_id_users_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "class_advisors_teacher_idx" ON "class_advisors" USING btree ("teacher_id");
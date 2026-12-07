create table if not exists "plugin" ("installer_id" text not null, "loader_id" text not null, "revision" text, "plugin_id" text not null primary key, "meta" text not null, "config" text, "enable" integer not null check (enable in (0, 1)), "install_input" text not null, "display_name" text);
create index if not exists "plugin_enable" on "plugin" ("enable");
create index if not exists "plugin_plugin_id" on "plugin" ("plugin_id")

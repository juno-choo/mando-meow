-- Run this in your Supabase SQL editor

-- Phrases table (populated by the Python pipeline)
create table if not exists phrases (
  id bigint generated always as identity primary key,
  english text not null unique,
  chinese text not null,
  pinyin text not null,
  category text,
  audio_path text,
  created_at timestamptz default now()
);

-- Learned phrases table (populated by the app's manual input form)
create table if not exists learned_phrases (
  id bigint generated always as identity primary key,
  chinese text not null,
  notes text,
  learned_at timestamptz not null default now()
);

-- Enable public read access for phrases
alter table phrases enable row level security;
create policy "public read phrases" on phrases for select using (true);

-- Enable insert for learned_phrases (anon users can log)
alter table learned_phrases enable row level security;
create policy "public insert learned" on learned_phrases for insert with check (true);
create policy "public read learned" on learned_phrases for select using (true);

-- Storage bucket (create this in Supabase dashboard: Storage > New bucket)
-- Bucket name: audio
-- Public: true

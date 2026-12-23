-- Story copy that lived only in src/data/site.ts moves into the books table.
alter table public.books add column tropes text[] not null default '{}', add column hero_hook text;

update public.books set genre = 'MM Hockey Romance', hero_hook = 'A hockey captain × his former bully. Revenge, rivalry, and a reversal of power.',
  tropes = array['revenge', 'former bully', 'hockey romance', 'power reversal'],
  cover_path = '/images/books/knotting-my-bully-on-ice.jpg'
where slug = 'knotting-my-bully-on-ice-scentless-obsession-2';

update public.books set genre = 'Hockey & Werewolf Romance', hero_hook = 'A med student × an Alpha hockey captain. A fated bond between two very different worlds.',
  tropes = array['fated mates', 'med-school heroine', 'Alpha hockey captain', 'hidden world'],
  cover_path = '/images/books/a-nerd-for-the-hockey-alpha.jpg'
where slug = 'a-nerd-for-the-hockey-alpha';

update public.books set genre = 'Werewolf Romance', hero_hook = 'A wife × her Alpha husband. A fractured marriage and a bond she is ready to leave.',
  tropes = array['fated mates', 'divorce', 'pregnancy', 'pack politics', 'escape'],
  cover_path = '/images/books/99-times-divorced.jpg'
where slug = '99-times-divorced-my-alpha-husband-wants-me-back';

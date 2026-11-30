import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function openCommunityDatabase(filename) {
  const sqlite = new DatabaseSync(filename);
  sqlite.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
  sqlite.exec(readFileSync(new URL('../drizzle/0000_community.sql', import.meta.url), 'utf8'));

  // Match the parameterized interface used by D1 so both environments execute identical SQL.
  function prepare(sql, values = []) {
    const statement = sqlite.prepare(sql);
    return {
      bind: (...args) => prepare(sql, args),
      first: () => statement.get(...values),
      run: () => ({ meta: { changes: statement.run(...values).changes } }),
      all: () => ({ results: statement.all(...values) }),
    };
  }
  return { prepare, batch: statements => statements.map(item => item.all()), close: () => sqlite.close() };
}

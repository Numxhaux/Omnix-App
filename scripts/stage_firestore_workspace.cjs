const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { realpathSync } = require('node:fs');
const { dirname, resolve } = require('node:path');

const sourceProject = 'qsaaipuaxcreiljnwcgs';
const database = 'projects/omnix-61746/databases/omnix';
const source = resolve(__dirname, '../../Omnix');
const tables = {
  profiles: ['id'], workspaces: ['id'], workspace_members: ['id'],
  workspace_channels: ['id'], workspace_channel_members: ['channel_id', 'user_id'],
  workspace_channel_messages: ['id'], workspace_tasks: ['id'], workspace_decisions: ['id'],
  workspace_initiatives: ['id'], workspace_decision_tasks: ['decision_id', 'task_id'],
  workspace_initiative_channels: ['initiative_id', 'channel_id'], workspace_mentions: ['id'],
  workspace_activity_events: ['id'], workspace_operational_timeline: ['id'],
  workspace_invites: ['id'], conversations: ['id'], messages: ['id'],
  files: ['id'], file_versions: ['id'], documents: ['id'],
};

const hash = value => createHash('sha256').update(value).digest('hex');
class MigrationError extends Error {}

function sourceSnapshot() {
  // A single read-only statement gives all selected tables the same source snapshot.
  const selects = Object.keys(tables).map(table => {
    const data = table === 'workspace_invites' ? "to_jsonb(entry) - 'token'" : 'to_jsonb(entry)';
    return `SELECT '${table}' AS table_name, ${data} AS record FROM public.${table} AS entry`;
  });
  let output;
  const env = { ...process.env };
  delete env.npm_config_package;
  delete env.npm_config_call;
  try {
    output = execFileSync('npx', ['-y', 'supabase@latest', 'db', 'query', `--remote=${sourceProject}`, '--read-only', selects.join(' UNION ALL ')], {
      cwd: source, env, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch { throw new MigrationError('Supabase rejected the read-only workspace snapshot query.'); }
  const rows = JSON.parse(output.slice(output.indexOf('{'))).rows;
  const seen = new Set();
  return rows.map(({ table_name: table, record }) => {
    const key = tables[table].map(field => record[field]);
    if (key.some(value => typeof value !== 'string' || !/^[a-zA-Z0-9-]+$/.test(value))) throw new MigrationError(`Invalid source key in ${table}.`);
    const id = `${table}/rows/${key.join('_')}`;
    if (seen.has(id)) throw new MigrationError(`Duplicate source key in ${table}.`);
    seen.add(id);
    const payload = JSON.stringify(record);
    if (Buffer.byteLength(payload) > 900_000) throw new MigrationError(`A ${table} record exceeds the staging document limit.`);
    return { id, payload, digest: hash(payload) };
  }).sort((a, b) => a.id.localeCompare(b.id));
}

async function firestoreClient() {
  // Use the authenticated Firebase CLI account without extracting or writing its tokens.
  const executable = execFileSync('sh', ['-c', 'command -v firebase'], { encoding: 'utf8' }).trim();
  const lib = resolve(dirname(realpathSync(executable)), '..');
  const { getGlobalDefaultAccount } = require(resolve(lib, 'auth.js'));
  const { requireAuth } = require(resolve(lib, 'requireAuth.js'));
  const { Client } = require(resolve(lib, 'apiv2.js'));
  await requireAuth(getGlobalDefaultAccount() || {});
  return new Client({ urlPrefix: 'https://firestore.googleapis.com', apiVersion: 'v1' });
}

async function main() {
  const options = process.argv.slice(2);
  const apply = options.length === 1 && options[0] === '--apply';
  const verify = options.length === 1 && options[0] === '--verify';
  const seedMentions = options.length === 1 && options[0] === '--seed-mentions';
  const verifyMentions = options.length === 1 && options[0] === '--verify-mentions';
  if (options.length && !apply && !verify && !seedMentions && !verifyMentions) throw new MigrationError('Use --apply, --verify, --seed-mentions, --verify-mentions, or no arguments.');
  const rows = sourceSnapshot();
  const id = hash(JSON.stringify(rows.map(row => [row.id, row.digest]))).slice(0, 24);
  const root = `${database}/documents/migrationSnapshots/${id}`;
  console.log(`Workspace snapshot ${id}: ${rows.length} rows across ${Object.keys(tables).length} tables.`);
  if (!apply && !verify && !seedMentions && !verifyMentions) return;

  const client = await firestoreClient();
  if (seedMentions || verifyMentions) {
    await reconcileWorkspaceMentions(client, rows, seedMentions);
    return;
  }
  if (verify) {
    const manifest = await client.get(`/${root}`);
    if (manifest.body.fields?.status?.stringValue !== 'verified' || Number(manifest.body.fields?.count?.integerValue) !== rows.length) {
      throw new MigrationError('The Firestore manifest did not match the current source snapshot.');
    }
  }
  const update = (name, fields) => ({ update: { name, fields } });
  for (let offset = 0; offset < rows.length; offset += 50) {
    const batch = rows.slice(offset, offset + 50);
    if (apply) {
      await client.post(`/${database}/documents:commit`, { writes: batch.map(row =>
        update(`${root}/tables/${row.id}`, { recordJson: { stringValue: row.payload }, sha256: { stringValue: row.digest } })) });
    }
    const response = await client.post(`/${database}/documents:batchGet`, { documents: batch.map(row => `${root}/tables/${row.id}`) });
    const found = new Map(response.body.filter(item => item.found).map(item => [item.found.name, item.found.fields]));
    if (batch.some(row => {
      const fields = found.get(`${root}/tables/${row.id}`);
      return fields?.sha256?.stringValue !== row.digest || hash(fields.recordJson.stringValue) !== row.digest;
    })) throw new MigrationError(`Snapshot verification failed at row ${offset + 1}.`);
  }
  if (apply) {
    await client.post(`/${database}/documents:commit`, { writes: [update(root, {
      status: { stringValue: 'verified' }, count: { integerValue: String(rows.length) },
    })] });
  }
  console.log(`Verified ${rows.length} staged workspace records against their source content.`);
}

async function reconcileWorkspaceMentions(client, rows, write) {
  const mentions = rows.filter(row => row.id.startsWith('workspace_mentions/rows/')).map(row => JSON.parse(row.payload));
  const fieldsFor = mention => Object.fromEntries(Object.entries(mention).map(([key, value]) => {
    if (value !== null && typeof value !== 'string') throw new MigrationError('Unexpected workspace mention column type.');
    return [key, value === null ? { nullValue: null } : { stringValue: value }];
  }));
  for (let offset = 0; offset < mentions.length; offset += 50) {
    const batch = mentions.slice(offset, offset + 50);
    const nameFor = mention => `${database}/documents/workspace_mentions/${mention.id}`;
    const response = await client.post(`/${database}/documents:batchGet`, { documents: batch.map(nameFor) });
    const existing = new Map(response.body.filter(item => item.found).map(item => [item.found.name, item.found.fields]));
    const writes = [];
    for (const mention of batch) {
      const name = nameFor(mention);
      const fields = fieldsFor(mention);
      if (existing.has(name)) {
        if (Object.entries(fields).some(([key, value]) => JSON.stringify(existing.get(name)?.[key]) !== JSON.stringify(value))) {
          throw new MigrationError('Firestore mentions already contain different data. No existing records were overwritten.');
        }
      } else {
        if (!write) throw new MigrationError('A source mention is missing from Firestore.');
        writes.push({ update: { name, fields }, currentDocument: { exists: false } });
      }
    }
    if (writes.length) await client.post(`/${database}/documents:commit`, { writes });
  }
  if (!write) {
    const result = await client.post(`/${database}/documents:runAggregationQuery`, { structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: 'workspace_mentions' }] },
      aggregations: [{ alias: 'total', count: {} }],
    } });
    const total = Number(result.body.find(item => item.result)?.result.aggregateFields.total.integerValue);
    if (total !== mentions.length) throw new MigrationError('Firestore and Supabase have different mention counts.');
  }
  if (!write && mentions.length) {
    const sample = mentions[0];
    const groups = [
      ['workspace_id', 'mentioned_user_id'],
      ['workspace_id', 'mentioned_user_id', 'read_at'],
      ['workspace_id', 'source_type', 'source_id'],
    ];
    for (const group of groups) {
      const filters = group.map(fieldPath => {
        const field = { fieldPath };
        if (fieldPath === 'read_at') return { unaryFilter: { field, op: 'IS_NULL' } };
        const value = { stringValue: sample[fieldPath] };
        if (fieldPath === 'source_id') return { fieldFilter: { field, op: 'IN', value: { arrayValue: { values: [value] } } } };
        return { fieldFilter: { field, op: 'EQUAL', value } };
      });
      await client.post(`/${database}/documents:runQuery`, { structuredQuery: {
        from: [{ collectionId: 'workspace_mentions' }], where: { compositeFilter: { op: 'AND', filters } },
        orderBy: [{ field: { fieldPath: 'created_at' }, direction: group.includes('source_id') ? 'ASCENDING' : 'DESCENDING' }], limit: 1,
      } });
    }
  }
  console.log(`${write ? 'Reconciled' : 'Verified'} ${mentions.length} workspace mentions for the Firestore Inbox rollout.`);
}

main().catch(error => {
  // Remote validation errors can echo document contents. Log status only.
  console.error(error instanceof MigrationError ? error.message : error.status ? `Firestore request failed (${error.status}).` : error.code ? `Migration failed (${error.code}).` : 'Workspace snapshot failed.');
  process.exitCode = 1;
});

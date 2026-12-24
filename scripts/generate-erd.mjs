import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const schema = readFileSync(new URL('apps/api/prisma/schema.prisma', root), 'utf8');
const models = [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)].map((match) => {
  const fields = match[2].split('\n').map((line) => line.trim()).filter((line) => /^\w+\s+\w/.test(line)).map((line) => {
    const [, name, type, attributes] = line.match(/^(\w+)\s+([\w\[\]?]+)\s*(.*)$/);
    return { name, type, attributes };
  });
  return { name: match[1], body: match[2], table: match[2].match(/@@map\("([^\"]+)"\)/)?.[1] ?? match[1], fields };
});
if (!models.length || new Set(models.map((model) => model.name)).size !== models.length) throw new Error('Schema không có model hoặc có model trùng tên.');
const modelByName = new Map(models.map((model) => [model.name, model]));
const modelNames = new Set(modelByName.keys());
const keyFields = (model, key) => new Set([...model.body.matchAll(new RegExp(`@@${key}\\(\\[([^\\]]+)\\]`, 'g'))].flatMap((match) => match[1].split(',').map((part) => part.trim())));
const relationFields = (field) => field.attributes.match(/fields:\s*\[([^\]]+)\]/)?.[1].split(',').map((part) => part.trim()) ?? [];
const lines = ['erDiagram'];
const dictionary = ['# Từ điển cột cơ sở dữ liệu NutriNest', '', 'Tệp được tạo bằng `npm run db:erd` từ `apps/api/prisma/schema.prisma`. PK: khóa chính; FK: khóa ngoại; UK: thuộc ràng buộc duy nhất. Các nhóm cột của khóa ghép được ghi rõ trong schema và migration.', ''];
for (const model of models) {
  const primary = keyFields(model, 'id');
  const unique = keyFields(model, 'unique');
  const foreign = new Set(model.fields.flatMap(relationFields));
  lines.push(`  ${model.table} {`);
  dictionary.push(`## ${model.table} (${model.name})`, '', '| Cột PostgreSQL | Kiểu Prisma | Cho phép NULL | Khóa |', '| --- | --- | --- | --- |');
  for (const field of model.fields.filter((field) => !modelNames.has(field.type.replace(/[\[\]?]/g, '')))) {
    const column = field.attributes.match(/@map\("([^\"]+)"\)/)?.[1] ?? field.name;
    const keys = [];
    if (field.attributes.includes('@id') || primary.has(field.name)) keys.push('PK');
    if (foreign.has(field.name)) keys.push('FK');
    if (field.attributes.includes('@unique') || unique.has(field.name)) keys.push('UK');
    const type = field.type.replace('?', '');
    if (keys.includes('PK') || keys.includes('FK') || ['name', 'code', 'status'].includes(field.name)) {
      lines.push(`    ${type} ${column}${keys.length ? ` ${keys.join(',')}` : ''}`);
    }
    const native = field.attributes.match(/@db\.(\w+(?:\([^)]*\))?)/)?.[1];
    dictionary.push(`| \`${column}\` | ${field.type}${native ? ` / ${native}` : ''} | ${field.type.endsWith('?') ? 'Có' : 'Không'} | ${keys.join(', ') || '—'} |`);
  }
  lines.push('  }');
  dictionary.push('');
}
let relations = 0;
for (const model of models) {
  for (const field of model.fields) {
    const target = modelByName.get(field.type.replace('?', ''));
    const keys = relationFields(field);
    if (!target || !keys.length) continue;
    const optional = field.type.endsWith('?');
    lines.push(`  ${target.table} ${optional ? '|o' : '||'}--o{ ${model.table} : "${field.name}"`);
    relations++;
  }
}
const output = new URL('docs/database/', root);
mkdirSync(output, { recursive: true });
const mermaid = `${lines.join('\n')}\n`;
writeFileSync(new URL('nutrinest-erd.mmd', output), mermaid);
writeFileSync(new URL('ERD.md', output), `# Sơ đồ quan hệ thực thể NutriNest\n\nTạo tự động từ Prisma schema: **${models.length} bảng**, **${relations} quan hệ khóa ngoại**. Hiển thị khóa chính, khóa ngoại và một số cột nhận diện; xem [từ điển cột](TU-DIEN-COT.md) và [giải thích thiết kế](THIET-KE.md) để tra cứu đầy đủ.\n\n[Mở bản SVG minh chứng Buổi 3 để phóng to](nutrinest-erd.svg). Bản Mermaid dưới đây được tạo lại bằng \`npm run db:erd\`; khi thay đổi schema, dùng bản Mermaid mới làm nguồn đối chiếu.\n\n\`\`\`mermaid\n${mermaid}\`\`\`\n`);
writeFileSync(new URL('TU-DIEN-COT.md', output), `${dictionary.join('\n').trimEnd()}\n`);
console.log(`Đã tạo ERD và từ điển cột: ${models.length} bảng, ${relations} quan hệ tại ${fileURLToPath(output)}.`);

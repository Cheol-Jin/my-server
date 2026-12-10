// 메모 API 통합 테스트: 실제 서버를 띄우고 실제 Oracle DB에 요청을 보냄
// 실행: npm test  (로컬에서는 .env, GitHub Actions에서는 환경 변수로 DB에 접속)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

const PORT = 3100; // 평소 쓰는 3000번과 겹치지 않게
const BASE = `http://localhost:${PORT}`;
const json = { 'Content-Type': 'application/json' };

let server;
const createdIds = []; // 테스트가 만든 메모는 끝나고 지움

before(async () => {
  server = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT) },
  });

  // '서버 시작' 로그가 나올 때까지 기다림 (DB 연결 실패하면 바로 실패)
  await new Promise((resolve, reject) => {
    let log = '';
    const timer = setTimeout(() => reject(new Error(`서버가 시작되지 않음:\n${log}`)), 60_000);
    const onData = (chunk) => {
      log += chunk;
      if (log.includes('서버 시작')) { clearTimeout(timer); resolve(); }
    };
    server.stdout.on('data', onData);
    server.stderr.on('data', onData);
    server.on('exit', (code) => { clearTimeout(timer); reject(new Error(`서버 종료 (코드 ${code}):\n${log}`)); });
  });
});

after(async () => {
  for (const id of createdIds) {
    await fetch(`${BASE}/api/memos/${id}`, { method: 'DELETE' }).catch(() => {});
  }
  server?.kill();
});

async function createMemo(content) {
  const res = await fetch(`${BASE}/api/memos`, {
    method: 'POST', headers: json, body: JSON.stringify({ content }),
  });
  const body = await res.json();
  if (res.status === 201) createdIds.push(body.id);
  return { res, body };
}

test('메모 화면(/)이 열린다', async () => {
  const res = await fetch(BASE);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<title>메모<\/title>/);
});

test('메모를 만들고 목록과 단건 조회에서 볼 수 있다', async () => {
  const { res, body } = await createMemo('테스트 메모 – 한글 OK');
  assert.equal(res.status, 201);
  assert.equal(body.content, '테스트 메모 – 한글 OK');
  assert.ok(body.id);
  assert.ok(body.createdAt);

  const list = await (await fetch(`${BASE}/api/memos`)).json();
  assert.ok(list.some((m) => m.id === body.id), '목록에 새 메모가 있어야 함');

  const one = await (await fetch(`${BASE}/api/memos/${body.id}`)).json();
  assert.deepEqual(Object.keys(one).sort(), ['content', 'createdAt', 'id']);
});

test('메모를 수정할 수 있다', async () => {
  const { body } = await createMemo('수정 전');
  const res = await fetch(`${BASE}/api/memos/${body.id}`, {
    method: 'PUT', headers: json, body: JSON.stringify({ content: '수정 후' }),
  });
  assert.equal(res.status, 200);

  const one = await (await fetch(`${BASE}/api/memos/${body.id}`)).json();
  assert.equal(one.content, '수정 후');
});

test('메모를 삭제하면 다시 조회할 수 없다', async () => {
  const { body } = await createMemo('곧 삭제됨');
  const del = await fetch(`${BASE}/api/memos/${body.id}`, { method: 'DELETE' });
  assert.equal(del.status, 204);

  const again = await fetch(`${BASE}/api/memos/${body.id}`);
  assert.equal(again.status, 404);
});

test('빈 메모와 1000자를 넘는 메모는 거절한다', async () => {
  assert.equal((await createMemo('   ')).res.status, 400);
  assert.equal((await createMemo('가'.repeat(1000))).res.status, 201);
  assert.equal((await createMemo('가'.repeat(1001))).res.status, 400);
});

test('없는 메모를 수정하거나 삭제하면 404', async () => {
  const put = await fetch(`${BASE}/api/memos/999999999`, {
    method: 'PUT', headers: json, body: JSON.stringify({ content: 'x' }),
  });
  assert.equal(put.status, 404);
  const del = await fetch(`${BASE}/api/memos/999999999`, { method: 'DELETE' });
  assert.equal(del.status, 404);
});

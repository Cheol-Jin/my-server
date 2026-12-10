// .env 파일의 DB 접속 정보를 process.env로 불러오기 (Node 내장 기능)
// .env가 없으면(예: GitHub Actions) 이미 설정된 환경 변수를 그대로 씀
try {
  process.loadEnvFile();
} catch {
  console.log('.env 파일이 없어 환경 변수를 사용합니다');
}

const express = require('express');
const os = require('os');
const oracledb = require('oracledb');
const db = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json()); // 요청 본문(JSON)을 req.body로 읽기

// 누가 접속했는지 로그 남기기
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.ip} ${req.method} ${req.url}`);
  next();
});

// public 폴더의 파일(메모 웹 화면)을 그대로 보내 주기. '/'로 접속하면 public/index.html
app.use(express.static('public'));

app.get('/api/hello', (req, res) => {
  res.json({ message: 'hello', server: os.hostname(), time: new Date() });
});

const MAX_LENGTH = 1000; // memos.content 컬럼 크기(1000글자)와 맞춤

// 요청에서 메모 내용을 꺼내 검사. 문제가 있으면 오류 문구를 돌려줌
function readContent(body) {
  const content = typeof body?.content === 'string' ? body.content.trim() : '';
  if (!content) return { error: '메모 내용을 입력하세요' };
  if (content.length > MAX_LENGTH) return { error: `메모는 ${MAX_LENGTH}자까지 쓸 수 있습니다` };
  return { content };
}

// ---- 메모 API (Oracle DB의 memos 테이블) ----

// 목록 조회
app.get('/api/memos', async (req, res) => {
  const result = await db.query(
    'SELECT id "id", content "content", created_at "createdAt" FROM memos ORDER BY id DESC'
  );
  res.json(result.rows);
});

// 하나 조회
app.get('/api/memos/:id', async (req, res) => {
  const result = await db.query(
    'SELECT id "id", content "content", created_at "createdAt" FROM memos WHERE id = :id',
    { id: Number(req.params.id) }
  );
  if (result.rows.length === 0) return res.status(404).json({ error: '메모가 없습니다' });
  res.json(result.rows[0]);
});

// 만들기
app.post('/api/memos', async (req, res) => {
  const { content, error } = readContent(req.body);
  if (error) return res.status(400).json({ error });

  const result = await db.query(
    'INSERT INTO memos (content) VALUES (:content) RETURNING id, created_at INTO :id, :createdAt',
    {
      content,
      id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      createdAt: { dir: oracledb.BIND_OUT, type: oracledb.DATE },
    }
  );
  res.status(201).json({
    id: result.outBinds.id[0],
    content,
    createdAt: result.outBinds.createdAt[0],
  });
});

// 수정
app.put('/api/memos/:id', async (req, res) => {
  const { content, error } = readContent(req.body);
  if (error) return res.status(400).json({ error });

  const result = await db.query(
    'UPDATE memos SET content = :content WHERE id = :id',
    { content, id: Number(req.params.id) }
  );
  if (result.rowsAffected === 0) return res.status(404).json({ error: '메모가 없습니다' });
  res.json({ id: Number(req.params.id), content });
});

// 삭제
app.delete('/api/memos/:id', async (req, res) => {
  const result = await db.query('DELETE FROM memos WHERE id = :id', {
    id: Number(req.params.id),
  });
  if (result.rowsAffected === 0) return res.status(404).json({ error: '메모가 없습니다' });
  res.status(204).end();
});

// DB 오류 등 처리되지 않은 에러를 500으로 응답
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'DB 처리 중 오류가 났습니다' });
});

// DB 연결이 된 다음에 서버 시작
db.init()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`DB 연결 성공 (${process.env.DB_CONNECT})`);
      console.log(`서버 시작: http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('DB 연결 실패:', err.message);
    process.exit(1);
  });

// Ctrl+C로 끌 때 DB 연결도 정리
process.on('SIGINT', async () => {
  await db.close();
  process.exit(0);
});

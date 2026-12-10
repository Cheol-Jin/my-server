const oracledb = require('oracledb');

// SELECT 결과를 [값, 값] 배열 대신 { 컬럼명: 값 } 객체로 받기
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

let pool;

// 서버 시작 시 한 번: DB 연결 풀을 만들고, memos 테이블이 없으면 만든다
async function init() {
  pool = await oracledb.createPool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectString: process.env.DB_CONNECT,
    poolMin: 1,
    poolMax: 5,
  });

  await query(`
    CREATE TABLE IF NOT EXISTS memos (
      id         NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      content    VARCHAR2(1000 CHAR) NOT NULL,
      created_at TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL
    )
  `);
}

// SQL 한 번 실행: 풀에서 연결을 빌려 쓰고 바로 돌려준다
async function query(sql, binds = {}) {
  const conn = await pool.getConnection();
  try {
    return await conn.execute(sql, binds, { autoCommit: true });
  } finally {
    await conn.close();
  }
}

async function close() {
  if (pool) await pool.close(10);
}

module.exports = { init, query, close };

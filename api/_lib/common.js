/* 결제 서버 함수들이 함께 쓰는 도구 (밑줄로 시작하는 폴더라 주소로 노출되는 서버 함수가 아니다) */

const ALLOWED_HOST = /^(www\.)?manspick\.co\.kr$|^manspick-site[a-z0-9-]*\.vercel\.app$|^localhost(:\d+)?$/;

const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

// 본문 읽기: JSON과 폼(application/x-www-form-urlencoded) 둘 다 받는다
const parseText = (text) => {
  const t = String(text || '').trim();
  if (!t) return {};
  if (t[0] === '{' || t[0] === '[') return JSON.parse(t);
  return Object.fromEntries(new URLSearchParams(t));
};
const readBody = async (req) => {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string' || Buffer.isBuffer(req.body)) return parseText(req.body.toString('utf8'));
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return parseText(Buffer.concat(chunks).toString('utf8'));
};

// 결제 후 돌아올 주소의 앞부분. 허용된 도메인이 아니면 운영 도메인으로 고정한다.
const originOf = (req) => {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  return ALLOWED_HOST.test(host) ? `${host.startsWith('localhost') ? 'http' : 'https'}://${host}` : 'https://www.manspick.co.kr';
};

// 한국 시간 기준 날짜(yyyymmdd)와 시각(hhmmss)
const kstStamp = () => {
  const s = new Date(Date.now() + 9 * 3600 * 1000).toISOString();
  return { date: s.slice(0, 10).replace(/-/g, ''), time: s.slice(11, 19).replace(/:/g, '') };
};

const randomId = () => Math.random().toString(36).slice(2, 10).toUpperCase().padEnd(8, '0');

// 결제사 오류를 호출한 쪽으로 넘길 때 쓰는 오류 객체
const payError = (code, resultCode) => Object.assign(new Error(code), { code, resultCode: resultCode || null });

module.exports = { json, readBody, originOf, kstStamp, randomId, payError };

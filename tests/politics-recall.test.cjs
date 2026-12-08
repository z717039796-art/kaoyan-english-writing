// Run from the repository with: node --test tests/politics-recall.test.cjs
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const html = readFileSync(join(__dirname, '..', 'politics.html'), 'utf8');
function section(start, end) {
  const from = html.indexOf(start);
  const to = html.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, 'Expected scorer source in politics.html');
  return html.slice(from, to);
}

const scorerSource = section('function answerParagraphs(', 'function renderStudyCompare(') +
  section('function normalizePoliticsRecall(', 'function renderPoliticsRecallGrade(');
const scorePoliticsRecall = new Function(scorerSource + '\nreturn scorePoliticsRecall;')();
const material = JSON.parse(html.match(/id="material">([\s\S]*?)<\/script>/)[1]);
const items = material.chapters.flatMap(chapter => chapter.items);
const transfer = items.find(item => item.id === 'a3-4');

const cases = [
  [
    "共性和个性在一定条件下相互转化。",
    1
  ],
  [
    "共性和个性在一定条件下不能相互转化。",
    0
  ],
  [
    "共性和个性在一定条件下并不能相互转化。",
    0
  ],
  [
    "普遍性和特殊性不能在一定条件下彼此转化。",
    0
  ],
  [
    "普遍性和特殊性在一定条件下无法实现互相转化。",
    0
  ],
  [
    "普遍性和特殊性在一定条件下可以互相转化。",
    1
  ],
  [
    "共性与个性在一定条件下彼此转化是不可能的。",
    0
  ],
  [
    "共性和个性在一定条件下并非不能相互转化。",
    1
  ],
  [
    "共性和个性在一定条件下相互转化，不能把普遍性和特殊性混为一谈。",
    1
  ],
  [
    "没有离开个性的共性，共性和个性在一定条件下相互转化。",
    2
  ]
];

for (const [answer, points] of cases) {
  test(answer, () => {
    const result = scorePoliticsRecall(transfer, answer);
    assert.equal(result.score, points);
    assert.equal(result.rows.find(row => row.text.endsWith('相互转化')).matched, points > 0);
  });
}

test('Model answers still receive full credit when scoreable', () => {
  for (const item of items) {
    const result = scorePoliticsRecall(item, item.answer);
    if (result) assert.equal(result.score, result.rows.length, item.id);
  }
});

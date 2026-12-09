// Cadence の動作確認（GitHub Pages 版＝この端末に保存するモード）
// 使い方：npm test   （Playwright と Chromium が入っている環境で動く）
const path = require('path');
const { chromium } = require('playwright');

const URL = 'file://' + path.resolve(__dirname, '../docs/index.html');
let failed = 0;
function ok(cond, name) {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name);
  if (!cond) failed++;
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  async function fresh(viewport) {
    const page = await browser.newPage({ viewport: viewport || { width: 1100, height: 900 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('#v-day .date-head');
    return page;
  }
  const store = page => page.evaluate(() => JSON.parse(localStorage.getItem('cadence.v2') || 'null'));
  const tick = page => page.waitForTimeout(400); // 保存は 250ms あとなので少し待つ

  console.log('やること');
  let page = await fresh();
  await page.click('#tab-tasks');
  await page.fill('#newTask', 'テスト用のやること');
  await page.click('form.task-form button[type=submit]');
  await tick(page);
  let s = await store(page);
  ok(Object.values(s.tasks).some(t => t.title === 'テスト用のやること'), '追加できる');
  await page.click('.task .body');
  await page.click('.sheet button:has-text("削除")');
  await page.click('.sheet button:has-text("もう一度押すと削除")');
  await tick(page);
  ok(Object.keys((await store(page)).tasks).length === 0, '削除できる');
  await page.click('#toastBox button:has-text("元にもどす")');
  await tick(page);
  ok(Object.values((await store(page)).tasks).some(t => t.title === 'テスト用のやること'), '「元にもどす」で戻る');

  console.log('予定');
  await page.click('#tab-day');
  await page.click('button:has-text("＋ 予定・行事を追加")');
  await page.selectOption('#evCat', 'kk'); // 行事でない種類（リストに出る）
  await page.fill('#evTitle', '運動会の打ち合わせ');
  await page.click('.sheet button.primary:has-text("保存")');
  await tick(page);
  ok(Object.values((await store(page)).events).length === 1, '追加できる');
  await page.click('.ev:has-text("運動会の打ち合わせ")');
  await page.click('.sheet button:has-text("コピー")');
  await page.click('.sheet button:has-text("キャンセル")');
  await tick(page);
  ok(Object.values((await store(page)).events).length === 1, 'コピーしてキャンセルしても増えない');
  await page.click('.ev:has-text("運動会の打ち合わせ")');
  await page.click('.sheet button:has-text("コピー")');
  await page.click('.sheet button.primary:has-text("保存")');
  await tick(page);
  ok(Object.values((await store(page)).events).length === 2, 'コピーして保存すると増える');

  console.log('さがす');
  await page.click('#searchBtn');
  await page.fill('#searchQ', '運動会');
  await page.waitForTimeout(250);
  ok((await page.locator('.search-res li').count()) === 2, '予定が見つかる');
  await page.keyboard.press('Escape');
  ok((await page.locator('.overlay').count()) === 0, 'Esc で閉じる');

  console.log('児童の呼び名と出欠');
  // B さんを欠席に、C さんのメモを書く
  await page.click('.att-row:has-text("Bさん") button:has-text("欠席")');
  await page.fill('#kid2', 'Cさんのメモ');
  await page.click('#tab-settings'); // フォーカスが外れて保存される
  await tick(page);
  s = await store(page);
  const today = Object.keys(s.days)[0];
  ok(s.days[today].att[1].s === '欠席', 'B さんの欠席が入る');
  await page.click('.kid-edit .r:nth-child(2) button[aria-label="上へ"]');
  await tick(page);
  s = await store(page);
  ok(s.settings.kids.join() === 'Bさん,Aさん,Cさん', '並べかえできる');
  ok(s.days[today].att[0] && s.days[today].att[0].s === '欠席' && !s.days[today].att[1], '並べかえても欠席は B さんについたまま');
  await page.click('.kid-edit .r:nth-child(2) button:has-text("消す")');
  await page.click('.kid-edit .r:nth-child(2) button:has-text("もう一度で消す")');
  await tick(page);
  s = await store(page);
  ok(s.settings.kids.join() === 'Bさん,Cさん', 'A さんを消せる');
  ok(s.days[today].kids[1] === 'Cさんのメモ' && s.days[today].att[0].s === '欠席', '消しても B・C さんの記録はずれない');
  await page.click('#toastBox button:has-text("元にもどす")');
  await tick(page);
  s = await store(page);
  ok(s.settings.kids.join() === 'Bさん,Aさん,Cさん' && s.days[today].kids[2] === 'Cさんのメモ', '「元にもどす」で戻る');

  console.log('くり返し');
  page = await fresh();
  await page.evaluate(() => { document.querySelector('#dayJump').value = '2027-01-11'; document.querySelector('#dayJump').dispatchEvent(new Event('change')); });
  await page.click('button:has-text("＋ 予定・行事を追加")');
  await page.selectOption('#evCat', 'kk');
  await page.selectOption('#evRepeat', 'w1');
  await page.fill('#evRepeatUntil', '2027-02-08');
  await page.click('.sheet button.primary:has-text("保存")');
  await tick(page);
  s = await store(page);
  // 1/11 は成人の日なのでとばす → 1/18, 1/25, 2/1, 2/8
  let dates = Object.values(s.events).map(e => e.date).sort();
  ok(dates.join() === '2027-01-18,2027-01-25,2027-02-01,2027-02-08', '毎週の予定（祝日はとばす）：' + dates.join());
  ok(new Set(Object.values(s.events).map(e => e.series)).size === 1, '同じ series でまとまる');
  await page.evaluate(() => { document.querySelector('#dayJump').value = '2027-01-25'; document.querySelector('#dayJump').dispatchEvent(new Event('change')); });
  await page.click('.ev:has-text("職員会議")');
  await page.click('.sheet button:has-text("これ以降をまとめて削除")');
  await page.click('.sheet button:has-text("件削除")');
  await tick(page);
  dates = Object.values((await store(page)).events).map(e => e.date);
  ok(dates.join() === '2027-01-18', 'これ以降をまとめて削除');
  await page.click('#tab-tasks');
  await page.fill('#newTask', '週案を出す');
  await page.fill('#newTaskDue', '2027-01-15');
  await page.selectOption('#newTaskRep', 'week');
  await page.click('form.task-form button[type=submit]');
  await page.click('.task:has-text("週案を出す") input[type=checkbox]');
  await page.waitForTimeout(600);
  s = await store(page);
  const nextT = Object.values(s.tasks).filter(t => !t.done);
  ok(nextT.length === 1 && nextT[0].due === '2027-01-22' && nextT[0].rep === 'week', '毎週のやること：完了にすると次の分ができる');
  await page.click('#tab-day');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('ArrowRight');
  ok((await page.textContent('#v-day h1')).includes('1月26日'), '→ キーで次の日');

  console.log('ほかの画面');
  for (const v of ['month', 'week', 'tasks', 'settings', 'day']) {
    await page.click('#tab-' + v);
    ok(await page.locator('#v-' + v).isVisible(), v + ' が表示できる');
  }
  await page.focus('#tab-day');
  await page.keyboard.press('ArrowRight');
  ok(await page.locator('#v-month').isVisible(), '→ キーでタブを移れる');
  ok(await page.locator('#v-month button:has-text("印刷")').count() === 1, '月の画面に印刷ボタン');

  console.log('スマホの幅');
  page = await fresh({ width: 375, height: 800 });
  for (const v of ['day', 'month', 'week', 'tasks', 'settings']) {
    await page.click('#tab-' + v);
    const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    ok(!over, v + ' で横にはみ出さない');
  }

  ok(errors.length === 0, 'エラーが出ない' + (errors.length ? '：' + errors.join(' / ') : ''));
  await browser.close();
  console.log(failed ? '\n' + failed + ' 件 失敗' : '\nすべて成功');
  process.exit(failed ? 1 : 0);
})();

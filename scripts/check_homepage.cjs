/* Test the public directory with Playwright, using an isolated local preview.
   Run with node scripts/check_homepage.cjs http://127.0.0.1:8000/ */
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = new URL(process.argv[2]);
const cases = {
  'Tor': '/field-notes/tor-routed-agent/',
  'TOR': '/field-notes/tor-routed-agent/',
  'local AI agent': '/field-notes/tor-routed-agent/',
  'tor-routed': '/field-notes/tor-routed-agent/',
  'mutation': '/Lenny_Guides/interactive/mutation-testing-lab/',
  'missed bugs': '/Lenny_Guides/interactive/mutation-testing-lab/',
  'StatePort': '/StatePort-Site/',
  'stateport docs': '/StatePort-Site/docs/',
  'stateport papers': '/StatePort-Site/papers/',
  'stateport install': 'getting-started.html',
  'stateport benchmark': 'stateport-empirical-benchmark-v1.0.html',
  'stateport setup windows': 'getting-started.html',
  'stateport video': '/StatePort-Site/demos/',
  'stateport receipts': 'approvals-and-receipts.html',
  'stateport security': 'security-and-privacy.html',
  'stateport troubleshooting': 'troubleshooting.html',
  'stateport download': '/StatePort-Site/download/'
};

async function check(browser, width, fallback) {
  const touch = width < 600;
  const page = await browser.newPage({
    viewport:{width, height:touch ? 844 : 900}, hasTouch:touch, isMobile:touch, reducedMotion:'reduce'
  });
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  await page.route('**/*', route=>{
    const url = new URL(route.request().url());
    if(fallback && url.pathname === '/public-index.json') return route.abort();
    if(url.origin === base.origin) return route.continue();
    if(url.origin === 'https://lennertvhoy.github.io' && url.pathname.startsWith('/Lenny_Guides/'))
      return route.fulfill({status:302, headers:{location:new URL(url.pathname,base).href}});
    return route.abort();
  });
  await page.goto(base.href, {waitUntil:'networkidle'});
  const press = async sel => {
    const control = page.locator(sel);
    // A fragment can reveal a hidden panel on the next hashchange event.
    // Key presses on hidden buttons go to the body instead.
    await control.waitFor({state:'visible'});
    if (touch) await control.tap();
    else await control.press('Enter');
  };
  await press('#cmdk-trigger');
  for(const [query,target] of Object.entries(fallback?{Tor:cases.Tor}:cases)){
    await page.fill('#cmdk-input',query);
    await page.waitForTimeout(170);
    const top = page.locator('.cmdk-item-link').first();
    assert(new URL(await top.getAttribute('href'),base).pathname.endsWith(target),query);
    assert(await top.evaluate(el=>el.checkVisibility() && el.getBoundingClientRect().top>=0 &&
      el.getBoundingClientRect().bottom<=window.innerHeight), 'First match out of sight');
    if(query === 'Tor'){
      assert.match(await top.innerText(),/\bTor\b/);
      assert(!/calculator/i.test(await top.innerText()));
    }
  }
  await page.keyboard.press('Escape');
  await page.locator('#cmdk-dialog').waitFor({state:'hidden'});
  if(!fallback){
    await press('.masthead a[href$="#tools"]');
    for(const category of ['teaching','linux-local-ai','ai-workflows','all']){
      const selector='[data-filter="'+category+'"]';
      await press(selector);
      await page.waitForFunction(()=>document.querySelector('.masthead a[aria-current]')?.hash==='#tools');
      const count = await page.locator('#project-grid > li:visible').count();
      assert.equal(count,Number(await page.locator(selector+' .filter-count').textContent()));
    }
    await press('.listen-jump');
    await page.waitForFunction(()=>location.hash==='#audio-guide' && document.querySelector('#audio-guide').getClientRects().length > 0);
    // The native player is ready before the first Play request.
    await press('#audio-guide > div > details > summary');
    await page.waitForFunction(()=>document.querySelector('#hub-audio-el').duration>74);
    assert(await page.locator('#hub-audio-el').evaluate(e=>e.paused && e.duration < 75));
    await press('#hub-audio-play');
    await page.waitForFunction(()=>document.querySelector('#tour-position').textContent.startsWith('0:01'));
    await press('#hub-audio-fwd');
    await page.waitForFunction(()=>document.querySelector('#tour-position').textContent.startsWith('0:3'));
    await press('#hub-audio-play');
    assert(await page.locator('#hub-audio-el').evaluate(e=>e.paused && e.currentTime>=30));
  }
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--mute-audio']});
  try {
    for(const width of [1440,390]) for(const fallback of [false,true]) await check(browser,width,fallback);
  } finally {await browser.close();}
  console.log('Search order, fallback, section indicators, filters and playback controls passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});

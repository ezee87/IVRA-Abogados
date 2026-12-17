"""Homepage visual and interaction checks; saves evidence in validation/refinement/."""
import asyncio
import hashlib
import json
import sys
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'validation' / 'refinement'
OUT.mkdir(parents=True, exist_ok=True)
BASE = next((arg for arg in sys.argv[1:] if arg.startswith('http')), 'http://127.0.0.1:4176')
SIZES = [(1920, 1080), (1440, 900), (1366, 768), (1024, 768), (768, 1024), (390, 844)]
SECTIONS = ['la-firma', 'trayectoria', 'clientes', 'areas', 'equipo', 'primer-paso']

async def audit(browser, width, height):
    context = await browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=1)
    page = await context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.goto(BASE, wait_until='networkidle')
    await page.evaluate('document.fonts.ready')
    await page.evaluate('document.documentElement.style.scrollBehavior="auto"')
    for section in SECTIONS:
        await page.locator('#' + section).evaluate('(e)=>scrollTo({top:e.getBoundingClientRect().top+scrollY-110,behavior:"instant"})')
        await page.wait_for_timeout(650)
    await page.wait_for_timeout(500)
    record = await page.evaluate('''() => {
      const rect = e => {const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
      const p=document.querySelector('#equipo .section-heading .lead'),range=document.createRange();
      range.selectNodeContents(p);
      return {
        overflow:document.documentElement.scrollWidth-innerWidth,
        footerGap:document.documentElement.scrollHeight-(document.querySelector('footer').getBoundingClientRect().bottom+scrollY),
        sections:Object.fromEntries([...document.querySelectorAll('main > section[id]')].filter(e=>e.id!=='inicio').map(e=>[e.id,rect(e)])),
        logoCount:document.querySelectorAll('#clientes .logo-list img').length,
        privateCount:document.querySelectorAll('.clients__group--private img').length,
        publicCount:document.querySelectorAll('.clients__group--public img').length,
        clientDisclosure:document.querySelector('.clients__note').textContent,
        trajectoryDisclosure:document.querySelector('.trajectory__intro .lead').textContent,
        clientTitleLines:Math.round(rect(document.querySelector('#clients-title')).h/parseFloat(getComputedStyle(document.querySelector('#clients-title')).lineHeight)),
        brokenImages:[...document.querySelectorAll('main img[src]')].filter(e=>e.getAttribute('src')&&(!e.complete||!e.naturalWidth)).map(e=>e.src),
        metrics:[...document.querySelectorAll('.trajectory__figure')].map(e=>e.textContent),
        areaCards:[...document.querySelectorAll('#areas .practice-card')].map(rect),
        teamCards:[...document.querySelectorAll('#equipo .team-grid .person-card')].map(rect),
        teamDescription:p.textContent,
        teamLines:[...range.getClientRects()].map(r=>r.width),
        cardRoleCount:document.querySelectorAll('#equipo .person-card__role').length,
        contentOverflow:[...document.querySelectorAll('main > section h2,main > section p,.practice-card,.person-card')].filter(e=>{const r=e.getBoundingClientRect();return r.width && (r.left < -1 || r.right > innerWidth+1 || e.scrollWidth>e.clientWidth+2)}).map(e=>e.className)
      };
    }''')
    record.update(width=width, height=height, errors=errors)
    for section in SECTIONS:
        await page.locator('#' + section).evaluate('(e)=>scrollTo({top:e.getBoundingClientRect().top+scrollY-110,behavior:"instant"})')
        await page.wait_for_timeout(350)
        await page.screenshot(path=str(OUT / f'{width}-{section}.png'))
    await page.evaluate('scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"})')
    await page.wait_for_timeout(200)
    await page.screenshot(path=str(OUT / f'{width}-footer.png'))
    # Both home CTAs open the single existing four-step dialog.
    for selector in ['#primer-paso [data-ivra-open]', '.ivra-launch']:
        if selector == '.ivra-launch':
            await page.locator('#clientes').evaluate('(e)=>e.scrollIntoView({block:"center",behavior:"instant"})')
        await page.locator(selector).click()
        dialog = page.locator('.ivra-assistant')
        assert await dialog.is_visible()
        assert await page.locator('dialog.ivra-assistant').count() == 1
        assert await dialog.locator('legend').inner_text() == 'Área'
        assert await dialog.locator('input:checked').count() == 0
        assert not await dialog.locator('#ivra-back').is_visible()
        await dialog.locator('#ivra-next').click()
        assert await dialog.locator('.ivra-error').inner_text()
        for _ in range(4):
            await dialog.evaluate('(e)=>Promise.allSettled(e.getAnimations().map(a=>a.finished))')
            assert await dialog.evaluate('(e)=>e.scrollHeight<=e.clientHeight+1')
            await dialog.locator('input[type=radio]').first.check()
            await dialog.locator('#ivra-next').click()
        await dialog.evaluate('(e)=>Promise.allSettled(e.getAnimations().map(a=>a.finished))')
        assert await dialog.evaluate('(e)=>e.scrollHeight<=e.clientHeight+1')
        assert not await dialog.locator('#ivra-next').is_visible()
        assert await dialog.locator('#ivra-step dl dd').count() == 4
        assert await dialog.locator('a[href^="mailto:"]').count() == 1
        assert await dialog.locator('a[href^="https://wa.me/"]').count() == 1
        await dialog.locator('#ivra-back').click()
        assert await dialog.locator('input:checked').count() == 1
        await page.keyboard.press('Escape')
        await dialog.wait_for(state='hidden')
        await page.wait_for_function('(selector)=>document.querySelector(selector)===document.activeElement', arg=selector)
    record['sharedAssistantWorks'] = True
    for i in range(4):
        await page.locator(f'#equipo .person-card button[data-profile-index="{i}"]').first.click()
        await page.wait_for_function('()=>document.activeElement.matches("[data-team-modal-close]")')
        assert await page.locator('[data-team-profile-name]').inner_text()
        await page.keyboard.press('Escape')
        await page.locator('[data-team-modal]').wait_for(state='hidden')
    record['fourProfilesWork'] = True
    await context.close()
    return record

async def main():
    if '--verify-existing' in sys.argv:
        records = json.loads((OUT / 'audit.json').read_text(encoding='utf8'))
    else:
        async with async_playwright() as p:
            browser = await p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
            records = []
            for size in SIZES:
                record = await audit(browser, *size)
                records.append(record)
                print(json.dumps({'size':size,'heights':{k:round(v['h']) for k,v in record['sections'].items()},'teamLines':record['teamLines'],'overflow':record['overflow'],'errors':record['errors']},ensure_ascii=False),flush=True)
            await browser.close()
    (OUT / 'audit.json').write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding='utf8')
    failures = []
    assert len(records) == len(SIZES), 'Incomplete viewport audit'
    for r in records:
        if r['overflow'] or abs(r['footerGap'])>2 or r['brokenImages'] or r['contentOverflow'] or r['errors']:
            failures.append((r['width'],'overflow, images, footer, or console',r['contentOverflow']))
        if r['logoCount']!=8 or r['privateCount']!=4 or r['publicCount']!=4 or r['metrics']!=['+20','+50','6'] or r['cardRoleCount']:
            failures.append((r['width'],'home content'))
        if 'ficticias' not in r['clientDisclosure'] or 'ilustrativas' not in r['trajectoryDisclosure']:
            failures.append((r['width'],'missing disclosure'))
        if r['width']>=900:
            for key in SECTIONS[:-1]:
                if r['sections'][key]['h'] < r['height']-1:
                    failures.append((r['width'],'desktop section shorter than viewport',key))
            if r['clientTitleLines']!=1:
                failures.append((r['width'],'client heading wraps'))
            cards=r['areaCards']
            if len({round(c['x']) for c in cards})!=3 or len({round(c['y']) for c in cards})!=2:
                failures.append((r['width'],'practice layout'))
    baseline = ROOT / 'validation/refinement-baseline.json'
    if baseline.exists():
        before = json.loads(baseline.read_text(encoding='utf8'))
        grss = ROOT.parent/'GRSS/grss-vercel-demo'
        for rel, digest in before['grss'].items():
            assert hashlib.sha256((grss/rel).read_bytes()).hexdigest() == digest, 'GRSS changed: '+rel
    result = {'viewports':len(records),'failures':failures}
    (OUT/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
    print(json.dumps(result,ensure_ascii=False,indent=2))
    if failures:
        sys.exit(1)

asyncio.run(main())

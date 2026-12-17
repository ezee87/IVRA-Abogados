"""Local browser regression checks. Requires Python playwright and installed Chrome.

Run: python scripts/visual-check.py http://127.0.0.1:4176
Evidence is saved in the ignored validation/ directory.
"""
import asyncio
import json
import sys
from pathlib import Path
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4173'
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'validation'
OUT.mkdir(exist_ok=True)
WIDTHS = [1920, 1440, 1366, 1024, 768, 390]
ROUTES = ['/', '/la-firma/', '/areas-de-practica/', '/equipo/', '/sectores/', '/contacto/', '/aviso-de-privacidad/', '/404.html'] + [f'/areas-practica/{slug}/' for slug in ['constitucional-y-amparo', 'civil-y-mercantil', 'corporativo', 'regulatorio', 'recuperacion-de-cartera', 'familiar']]
RESULTS = []

async def audit(browser, route, width, semaphore):
    async with semaphore:
        context = await browser.new_context(viewport={'width':width,'height':1000 if width > 767 else 844}, device_scale_factor=1)
        page = await context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto(BASE + route, wait_until='networkidle')
        await page.evaluate('document.fonts.ready')
        await page.wait_for_timeout(1200)
        # Visit all sections to exercise the real scroll reveals and lazy images.
        await page.evaluate('document.documentElement.style.scrollBehavior="auto"')
        height = await page.evaluate('document.documentElement.scrollHeight')
        for top in range(0, height, 650):
            await page.evaluate('(top) => scrollTo({top,behavior:"instant"})', top)
            await page.wait_for_timeout(90)
        await page.wait_for_timeout(950)
        await page.evaluate('scrollTo({top:0,behavior:"instant"})')
        await page.wait_for_timeout(150)
        geometry = await page.evaluate('''() => ({
          width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
          bodyPadding:getComputedStyle(document.body).paddingBottom,
          footerGap:document.documentElement.scrollHeight-(document.querySelector('footer').getBoundingClientRect().bottom+scrollY),
          brokenImages:[...document.querySelectorAll('main img')].filter(i=>i.getAttribute('src') && (!i.complete||!i.naturalWidth)).map(i=>i.src),
          hiddenContent:[...document.querySelectorAll('[data-reveal]')].filter(e=>getComputedStyle(e).opacity==='0').length,
          h1s:document.querySelectorAll('main h1').length,
          overflowElements:[...document.querySelectorAll('main h1,main h2,main p,main .person-card,main .practice-card')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.left < -1||r.right>innerWidth+1)}).map(e=>e.className),
          portraitRatios:[...document.querySelectorAll('.person-card__image')].map(i=>+(i.getBoundingClientRect().height/i.getBoundingClientRect().width).toFixed(2))
        })''')
        slug = route.strip('/').replace('/','-').replace('.html','') or 'inicio'
        await page.screenshot(path=str(OUT/f'{slug}-{width}.png'), full_page=True)
        menu = page.locator('.wp-block-navigation__responsive-container-open')
        await menu.click()
        await page.wait_for_timeout(350)
        await page.locator('.wp-block-navigation-submenu__toggle').click()
        await page.wait_for_timeout(300)
        nav = await page.evaluate('''() => {
          const panel=document.querySelector('.wp-block-navigation__responsive-close'),r=panel.getBoundingClientRect();
          const header=document.querySelector('.site-header').getBoundingClientRect();
          const trigger=document.querySelector('.wp-block-navigation__responsive-container-open').getBoundingClientRect();
          const brand=document.querySelector('.site-brand').getBoundingClientRect();
          return {open:document.querySelector('.wp-block-navigation__responsive-container-open').getAttribute('aria-expanded')==='true',submenu:document.querySelector('.wp-block-navigation-submenu__toggle').getAttribute('aria-expanded')==='true',panelFits:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1,belowHeader:r.top>=header.bottom,backgroundInert:document.querySelector('main').inert,headerLayout:innerWidth>767?trigger.right<brand.left:brand.right<trigger.left};
        }''')
        if route == '/':
            await page.screenshot(path=str(OUT/f'menu-{width}.png'))
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(280)
        nav['closed'] = await menu.get_attribute('aria-expanded') == 'false'
        nav['focusRestored'] = await menu.evaluate('(e)=>e===document.activeElement')
        nav['backgroundRestored'] = not await page.locator('main').evaluate('(e)=>e.inert')
        record = {'route':route,'width':width,'geometry':geometry,'navigation':nav,'errors':errors}
        RESULTS.append(record)
        print(f'{width:4} {route}: overflow={geometry["scrollWidth"]-width}, footer-gap={geometry["footerGap"]:.1f}, errors={len(errors)}', flush=True)
        await context.close()

async def interactions(browser):
    tests = []
    for width in [1440,390]:
        context=await browser.new_context(viewport={'width':width,'height':900})
        page=await context.new_page()
        await page.goto(BASE+'/equipo/',wait_until='networkidle')
        await page.wait_for_timeout(900)
        for i in range(4):
            await page.locator(f'.person-card button[data-profile-index="{i}"]').first.click()
            await page.wait_for_timeout(300)
            name=await page.locator('[data-team-profile-name]').inner_text()
            await page.locator('[data-team-profile-next]').click()
            await page.wait_for_timeout(250)
            next_name=await page.locator('[data-team-profile-name]').inner_text()
            await page.keyboard.press('Escape')
            await page.wait_for_timeout(300)
            tests.append({'width':width,'profile':i,'opened':bool(name),'nextWorks':name!=next_name,'closed':await page.locator('[data-team-modal]').get_attribute('aria-hidden')=='true'})
        await page.goto(BASE+'/contacto/',wait_until='networkidle')
        await page.locator('.ivra-contact [data-ivra-open]').click()
        dialog=page.locator('.ivra-assistant')
        await dialog.locator('button[type=submit]').click()
        validation=await dialog.locator('.ivra-error').inner_text()
        for step in range(4):
            await dialog.locator('input[type=radio]').first.check()
            await dialog.locator('button[type=submit]').click()
        summary=await dialog.locator('#ivra-step dl').inner_text()
        mail=await dialog.locator('a[href^="mailto:"]').get_attribute('href')
        whatsapp=await dialog.locator('a[href^="https://wa.me/"]').get_attribute('href')
        await page.screenshot(path=str(OUT/f'consulta-resumen-{width}.png'))
        await dialog.locator('#ivra-back').click()
        backChecked=await dialog.locator('input:checked').count()==1
        await page.keyboard.press('Escape')
        tests.append({'width':width,'assistantValidation':bool(validation),'fourStepSummary':bool(summary),'mailPrepared':bool(mail),'whatsappPrepared':bool(whatsapp),'backRetainsAnswer':backChecked,'closed':not await dialog.is_visible()})
        await page.goto(BASE+'/contacto/?area=corporativo',wait_until='networkidle')
        await page.wait_for_timeout(200)
        tests.append({'width':width,'contextualArea':await dialog.is_visible() and await dialog.locator('legend').inner_text()=='Tipo de asunto'})
        await context.close()
    context=await browser.new_context(reduced_motion='reduce',viewport={'width':390,'height':844})
    page=await context.new_page();await page.goto(BASE+'/',wait_until='networkidle')
    tests.append({'reducedMotion':await page.evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches && !document.querySelector(".reveal-pending")')})
    await context.close()
    context=await browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844})
    page=await context.new_page();await page.goto(BASE+'/contacto/')
    tests.append({'noJavaScriptContact':await page.locator('main a[href^="mailto:"]').count()>0})
    await context.close()
    (OUT/'interactions.json').write_text(json.dumps(tests,indent=2),encoding='utf-8')
    return tests

async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
        semaphore=asyncio.Semaphore(6)
        await asyncio.gather(*(audit(browser,route,width,semaphore) for width in WIDTHS for route in ROUTES))
        checks=await interactions(browser)
        await browser.close()
    (OUT/'responsive-audit.json').write_text(json.dumps(RESULTS,indent=2),encoding='utf-8')
    failures=[r for r in RESULTS if r['geometry']['scrollWidth']>r['width'] or r['geometry']['overflowElements'] or abs(r['geometry']['footerGap'])>2 or r['geometry']['brokenImages'] or r['geometry']['hiddenContent'] or r['geometry']['h1s']!=1 or r['errors'] or not all(r['navigation'].values())]
    failed_checks=[c for c in checks if any(v is False for v in c.values())]
    print(json.dumps({'pagesAndWidths':len(RESULTS),'failures':[{'route':r['route'],'width':r['width'],'navigation':r['navigation']} for r in failures],'failedInteractions':failed_checks},indent=2))
    if failures or failed_checks:sys.exit(1)

asyncio.run(main())

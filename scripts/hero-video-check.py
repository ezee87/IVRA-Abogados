"""Focused hero QA. Python Playwright + installed Chrome; no frontend dependency.

python scripts/hero-video-check.py http://127.0.0.1:4176
"""
import asyncio
import json
import sys
from pathlib import Path
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4176'
OUT = Path(__file__).resolve().parent.parent / 'validation' / 'hero-video'
OUT.mkdir(parents=True, exist_ok=True)
SIZES = [(1920,1080),(1440,900),(1366,768),(1024,768),(768,1024),(390,844)]
CHECKS = []

async def normal(browser, width, height, semaphore):
    async with semaphore:
        context = await browser.new_context(viewport={'width':width,'height':height})
        page = await context.new_page()
        errors = []
        media_requests = set()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: media_requests.add(r.url) if '.mp4' in r.url else None)
        await page.add_init_script('''
          window.heroCLS=0; window.heroLoops=0;
          new PerformanceObserver(list=>list.getEntries().forEach(e=>{if(!e.hadRecentInput)window.heroCLS+=e.value})).observe({type:'layout-shift',buffered:true});
          document.addEventListener('DOMContentLoaded',()=>{
            const v=document.querySelector('.hero__video');let last=0;
            v.addEventListener('timeupdate',()=>{if(last>v.duration-1.5&&v.currentTime<1.5)window.heroLoops++;last=v.currentTime});
          });
        ''')
        await page.goto(BASE+'/', wait_until='networkidle')
        await page.wait_for_function('document.querySelector(".hero--video").classList.contains("is-video-playing")')
        await page.wait_for_function('window.heroLoops > 0', timeout=35000)
        state = await page.evaluate('''() => {
          const v=document.querySelector('.hero__video'),h=document.querySelector('.hero__shell').getBoundingClientRect(),r=v.getBoundingClientRect(),c=document.querySelector('.hero__content').getBoundingClientRect();
          return {autoplay:v.autoplay,muted:v.muted&&v.defaultMuted,loop:v.loop,playsInline:v.playsInline,noControls:!v.controls,playing:!v.paused&&v.readyState>=2,loopObserved:window.heroLoops>0,objectFit:getComputedStyle(v).objectFit==='cover',noArtificialMotion:getComputedStyle(v).transform==='none'&&getComputedStyle(document.querySelector('.hero__media')).transform==='none',coversHero:r.left<=h.left&&r.top<=h.top&&r.right>=h.right&&r.bottom>=h.bottom,contentFits:c.left>=0&&c.right<=innerWidth&&c.bottom<=h.bottom,noOverflow:document.documentElement.scrollWidth===innerWidth,noLayoutShift:window.heroCLS<.001,posterLoaded:document.querySelector('.hero__poster').naturalWidth>0,source:v.currentSrc,poster:v.poster,dimensions:[v.videoWidth,v.videoHeight]};
        }''')
        await page.screenshot(path=str(OUT/f'playing-{width}.png'))
        # Inspect the composition throughout the camera's real movement.
        for time in [2, 6, 10, 14]:
            await page.locator('video').evaluate('(v,t)=>v.currentTime=t',time)
            await page.wait_for_timeout(160)
            await page.locator('.hero__shell').screenshot(path=str(OUT/f'frame-{width}-{time}.png'))
        menu = page.locator('.wp-block-navigation__responsive-container-open')
        await menu.click()
        await page.wait_for_timeout(300)
        state['menuOpens'] = await menu.get_attribute('aria-expanded') == 'true'
        await page.locator('.wp-block-navigation-submenu__toggle').click()
        state['submenuOpens'] = await page.locator('.wp-block-navigation-submenu__toggle').get_attribute('aria-expanded') == 'true'
        await page.keyboard.press('Escape')
        state['menuRestoresContent'] = not await page.locator('main').evaluate('(e)=>e.inert')
        await page.evaluate('scrollTo({top:document.querySelector(".hero__shell").offsetHeight+1200,behavior:"instant"})')
        await page.wait_for_timeout(300)
        state['pausesOffscreen'] = await page.locator('video').evaluate('(v)=>v.paused')
        await page.evaluate('scrollTo({top:0,behavior:"instant"})')
        await page.wait_for_function('document.querySelector(".hero--video").classList.contains("is-video-playing")')
        state['resumesOnscreen'] = await page.locator('video').evaluate('(v)=>!v.paused')
        state['onlyOneVideoDownloaded'] = len(media_requests) == 1
        state['noJavaScriptErrors'] = not errors
        CHECKS.append({'width':width,**state,'errors':errors})
        await context.close()
        print(f'{width}: playback, loop, framing, menu and layout checked',flush=True)

async def fallbacks(browser):
    for mode in ['reduced','blocked','error','slow','nojs']:
        context = await browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce' if mode=='reduced' else 'no-preference',java_script_enabled=mode!='nojs')
        page = await context.new_page()
        requests=[]
        page.on('request',lambda r: requests.append(r.url) if '.mp4' in r.url else None)
        if mode=='blocked':
            await page.add_init_script('HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException("Blocked for test","NotAllowedError"))}')
        if mode=='error':
            await page.route('**/*.mp4',lambda route:route.abort())
        if mode=='slow':
            async def slow(route):
                await asyncio.sleep(2)
                await route.continue_()
            await page.route('**/*.mp4',slow)
        await page.goto(BASE+'/',wait_until='domcontentloaded')
        if mode!='nojs':
            await page.wait_for_function('document.querySelector(".hero__poster").naturalWidth>0')
        else:
            await page.wait_for_timeout(200)
        await page.wait_for_timeout(250)
        check=await page.locator('.hero__poster').evaluate('e=>e.complete&&e.naturalWidth>0')
        fallback=await page.locator('.hero__video').evaluate('v=>getComputedStyle(v).opacity==="0"||getComputedStyle(v).display==="none"')
        await page.screenshot(path=str(OUT/f'fallback-{mode}.png'))
        result={'mode':mode,'posterLoaded':check,'staticFallbackVisible':fallback}
        if mode in ['reduced','nojs']:result['noVideoDownload']=not requests
        if mode=='slow':
            await page.wait_for_function('document.querySelector(".hero--video").classList.contains("is-video-playing")')
            result['eventuallyPlays']=True
        CHECKS.append(result)
        await context.close()
    context=await browser.new_context(viewport={'width':1440,'height':900})
    page=await context.new_page();await page.goto(BASE+'/',wait_until='networkidle')
    await page.wait_for_function('document.querySelector(".hero--video").classList.contains("is-video-playing")')
    await page.emulate_media(reduced_motion='reduce');await page.wait_for_timeout(200)
    stopped=await page.locator('video').evaluate('v=>v.paused&&!v.getAttribute("src")')
    await page.emulate_media(reduced_motion='no-preference')
    await page.wait_for_function('document.querySelector(".hero--video").classList.contains("is-video-playing")')
    await page.set_viewport_size({'width':390,'height':844})
    await page.wait_for_function('document.querySelector("video").currentSrc.includes("mobile")&&!document.querySelector("video").paused')
    CHECKS.append({'mode':'preferences-and-resize','reducedMotionStopsDownload':stopped,'responsiveSourceSwitch':True})
    await context.close()

async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
        semaphore=asyncio.Semaphore(3)
        await asyncio.gather(*(normal(browser,w,h,semaphore) for w,h in SIZES))
        await fallbacks(browser)
        await browser.close()
    (OUT/'browser-checks.json').write_text(json.dumps(CHECKS,indent=2),encoding='utf-8')
    failures=[x for x in CHECKS if any(v is False for v in x.values())]
    print(json.dumps({'cases':len(CHECKS),'failures':failures},indent=2))
    if failures:raise SystemExit(1)

if __name__=='__main__':asyncio.run(main())

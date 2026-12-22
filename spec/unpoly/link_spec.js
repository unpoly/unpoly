let u = up.util
const e = up.element
const $ = jQuery

describe('up.link', function() {

  u = up.util

  describe('JavaScript', function() {

    require('./link_follow_fn_spec')

    describe('up.link.followOptions()', function() {

      it('parses the render options that would be used to follow the given link', function() {
        const link = fixture('a[href="/path"][up-method="PUT"][up-layer="new"]')
        const options = up.link.followOptions(link)
        expect(options.url).toEqual('/path')
        expect(options.method).toEqual('PUT')
        expect(options.layer).toEqual('new')
      })

      it('does not render', function() {
        const renderSpy = up.render.mock().and.returnValue(Promise.resolve())
        const link = fixture('a[href="/path"][up-method="PUT"][up-layer="new"]')
        const options = up.link.followOptions(link)
        expect(renderSpy).not.toHaveBeenCalled()
      })

      it('parses the link method from a [data-method] attribute so we can replace the Rails UJS adapter with Unpoly', function() {
        const link = fixture('a[href="/path"][data-method="patch"]')
        const options = up.link.followOptions(link)
        expect(options.method).toEqual('PATCH')
      })

      it("prefers a link's [up-href] attribute to its [href] attribute", function() {
        const link = fixture('a[href="/foo"][up-href="/bar"]')
        const options = up.link.followOptions(link)
        expect(options.url).toEqual('/bar')
      })

      it('defaults to { navigate: true }', function() {
        const [link] = htmlFixtureList('<a href="/path">label</a>')
        const options = up.link.followOptions(link)
        expect(options.navigate).toBe(true)
      })

      it('parses an [up-navigate=false] attribute as { navigate: false }', function() {
        const [link] = htmlFixtureList('<a href="/path" up-navigate="false">label</a>')
        const options = up.link.followOptions(link)
        expect(options.navigate).toBe(false)
      })

      it('parses an [up-on-finished] attribute', function() {
        window.onFinishedCallback = jasmine.createSpy('onFinished callback')
        const link = fixture('a[href="/path"][up-on-finished="nonce-specs-nonce window.onFinishedCallback(this)"]')
        const options = up.link.followOptions(link)

        expect(u.isFunction(options.onFinished)).toBe(true)
        options.onFinished()

        expect(window.onFinishedCallback).toHaveBeenCalledWith(link)

        delete window.onFinishedCallback
      })

      it('runs an [up-on-fail-finished] attribute after an error response has finished rendering', async function() {
        window.onFailFinishedCallback = jasmine.createSpy('onFailFinished callback')
        fixture('.success-target', { text: 'old text' })
        fixture('.failure-target', { text: 'old text' })
        const link = fixture('a[href="/path"][up-target=".success-target"][up-fail-target=".failure-target"][up-on-fail-finished="nonce-specs-nonce window.onFailFinishedCallback(result)"]')

        up.follow(link)
        await wait()

        jasmine.respondWithSelector('.failure-target', { status: 500, text: 'new text' })
        await wait()

        expect('.failure-target').toHaveText('new text')
        expect(window.onFailFinishedCallback).toHaveBeenCalledWith(jasmine.any(up.RenderResult))

        delete window.onFailFinishedCallback
      })

      it('parses an [up-background] attribute', function() {
        const link = fixture('a[href="/foo"][up-background="true"]')
        const options = up.link.followOptions(link)
        expect(options.background).toBe(true)
      })

      it('parses an [up-cache] attribute as boolean or string', function() {
        const [falseLink, autoLink] = htmlFixtureList(`
          <a href="/path" up-cache="false">label</a>
          <a href="/path" up-cache="auto">label</a>
        `)
        expect(up.link.followOptions(falseLink).cache).toBe(false)
        expect(up.link.followOptions(autoLink).cache).toBe('auto')
      })

      it('parses an [up-revalidate] attribute as boolean or string', function() {
        const [falseLink, autoLink] = htmlFixtureList(`
          <a href="/path" up-revalidate="false">label</a>
          <a href="/path" up-revalidate="auto">label</a>
        `)
        expect(up.link.followOptions(falseLink).revalidate).toBe(false)
        expect(up.link.followOptions(autoLink).revalidate).toBe('auto')
      })

      it('parses an [up-abort] attribute as boolean or string', function() {
        const [layerLink, falseLink] = htmlFixtureList(`
          <a href="/path" up-abort="layer">label</a>
          <a href="/path" up-abort="false">label</a>
        `)
        expect(up.link.followOptions(layerLink).abort).toBe('layer')
        expect(up.link.followOptions(falseLink).abort).toBe(false)
      })

      it('parses an [up-abortable=false] attribute as { abortable: false }', function() {
        const [link] = htmlFixtureList('<a href="/path" up-abortable="false">label</a>')
        const options = up.link.followOptions(link)
        expect(options.abortable).toBe(false)
      })

      it('parses an [up-expire-cache] attribute as boolean or URL pattern', function() {
        const [falseLink, patternLink] = htmlFixtureList(`
          <a href="/path" up-expire-cache="false">label</a>
          <a href="/path" up-expire-cache="/users/*">label</a>
        `)
        expect(up.link.followOptions(falseLink).expireCache).toBe(false)
        expect(up.link.followOptions(patternLink).expireCache).toBe('/users/*')
      })

      it('parses an [up-evict-cache] attribute as boolean or URL pattern', function() {
        const [trueLink, patternLink] = htmlFixtureList(`
          <a href="/path" up-evict-cache="true">label</a>
          <a href="/path" up-evict-cache="/users/*">label</a>
        `)
        expect(up.link.followOptions(trueLink).evictCache).toBe(true)
        expect(up.link.followOptions(patternLink).evictCache).toBe('/users/*')
      })

      it('parses an [up-reveal-top] attribute as boolean', function() {
        const [link] = htmlFixtureList('<a href="/path" up-reveal-top="true">label</a>')
        const options = up.link.followOptions(link)
        expect(options.revealTop).toBe(true)
      })

      it('parses an [up-reveal-max] attribute as number', function() {
        const [link] = htmlFixtureList('<a href="/path" up-reveal-max="150">label</a>')
        const options = up.link.followOptions(link)
        expect(options.revealMax).toBe(150)
      })

      it('parses an [up-reveal-padding] attribute as number', function() {
        const [link] = htmlFixtureList('<a href="/path" up-reveal-padding="20">label</a>')
        const options = up.link.followOptions(link)
        expect(options.revealPadding).toBe(20)
      })

      it('parses an [up-reveal-snap] attribute as number', function() {
        const [link] = htmlFixtureList('<a href="/path" up-reveal-snap="0">label</a>')
        const options = up.link.followOptions(link)
        expect(options.revealSnap).toBe(0)
      })

      it('parses an [up-save-scroll=false] attribute as boolean', function() {
        const [link] = htmlFixtureList('<a href="/path" up-save-scroll="false">label</a>')
        const options = up.link.followOptions(link)
        expect(options.saveScroll).toBe(false)
      })

      it('parses an [up-save-focus=false] attribute as boolean', function() {
        const [link] = htmlFixtureList('<a href="/path" up-save-focus="false">label</a>')
        const options = up.link.followOptions(link)
        expect(options.saveFocus).toBe(false)
      })

      it('parses an [up-use-keep] attribute as { keep }', function() {
        const link = fixture('a[href="/foo"][up-use-keep="false"]')
        const options = up.link.followOptions(link)
        expect(options.keep).toBe(false)
      })

      it('parses an [up-use-hungry] attribute as { hungry }', function() {
        const link = fixture('a[href="/foo"][up-use-hungry="false"]')
        const options = up.link.followOptions(link)
        expect(options.hungry).toBe(false)
      })

      it('parses an [up-use-data] attribute as a { data } object', function() {
        const link = fixture('a[href="/foo"][up-use-data="{ foo: 123 }"]')
        const options = up.link.followOptions(link)
        expect(options.data).toEqual({ foo: 123 })
      })

      it('does not default to an empty { data } object if no [up-use-data] is set', function() {
        const link = fixture('a[href="/foo"]')
        const options = up.link.followOptions(link)
        expect(options.data).toBeUndefined()
      })

      it('parses an [up-timeout] attribute', function() {
        const link = fixture('a[href="/foo"][up-timeout="20_000"]')
        const options = up.link.followOptions(link)
        expect(options.timeout).toBe(20000)
      })

      it('parses an [up-animation] attribute', function() {
        const link = fixture('a[href="/foo"][up-animation="move-from-top"]')
        const options = up.link.followOptions(link)
        expect(options.animation).toBe('move-from-top')
      })

      describe('[up-scroll]', function() {

        it('parses a scrolling option keyword', function() {
          const link = fixture('a[href="/foo"][up-scroll="top"]')
          const options = up.link.followOptions(link)
          expect(options.scroll).toBe('top')
        })

        it('parses a pixel value as a number (not as a string)', function() {
          const link = fixture('a[href="/foo"][up-scroll="367"]')
          const options = up.link.followOptions(link)
          expect(options.scroll).toBe(367)
        })

        it('parses a boolean value', function() {
          const link = fixture('a[href="/foo"][up-scroll="false"]')
          const options = up.link.followOptions(link)
          expect(options.scroll).toBe(false)
        })

      })

      it('parses an [up-scroll-behavior] attribute', function() {
        const link = fixture('a[href="/foo"][up-scroll-behavior="instant"]')
        const options = up.link.followOptions(link)
        expect(options.scrollBehavior).toBe('instant')
      })

      it('parses an [up-content] attribute', function() {
        const link = fixture('a[href="/foo"][up-content="new text"]')
        const options = up.link.followOptions(link)
        expect(options.content).toBe('new text')
      })

      it('parses an [up-history] attribute', function() {
        const link = fixture('a[href="/foo"][up-history="false"]')
        const options = up.link.followOptions(link)
        expect(options.history).toBe(false)
      })

      it('parses an [up-title] attribute', function() {
        const link = fixture('a[href="/foo"][up-title="false"]')
        const options = up.link.followOptions(link)
        expect(options.title).toBe(false)
      })

      it('parses an [up-location] attribute', function() {
        const link = fixture('a[href="/foo"][up-location="false"]')
        const options = up.link.followOptions(link)
        expect(options.location).toBe(false)
      })

      it('parses an [up-meta-tags] attribute', function() {
        const link = fixture('a[href="/foo"][up-meta-tags="false"]')
        const options = up.link.followOptions(link)
        expect(options.metaTags).toBe(false)
      })

      it('parses an [up-lang=false] attribute as boolean', function() {
        const link = fixture('a[href="/foo"][up-lang="false"]')
        const options = up.link.followOptions(link)
        expect(options.lang).toBe(false)
      })

      it('parses an [up-lang="string"] attribute as string', function() {
        const link = fixture('a[href="/foo"][up-lang="fr"]')
        const options = up.link.followOptions(link)
        expect(options.lang).toBe('fr')
      })

      it('parses an [up-focus-visible=false] attribute as boolean', function() {
        const link = fixture('a[href="/foo"][up-focus-visible="false"]')
        const options = up.link.followOptions(link)
        expect(options.focusVisible).toBe(false)
      })

      it('parses an [up-focus-visible="auto"] attribute as string', function() {
        const link = fixture('a[href="/foo"][up-focus-visible="auto"]')
        const options = up.link.followOptions(link)
        expect(options.focusVisible).toBe('auto')
      })

      it('parses an [up-match] attribute', function() {
        const link = fixture('a[href="/foo"][up-match="first"]')
        const options = up.link.followOptions(link)
        expect(options.match).toBe('first')
      })

      it('parses an [up-preview] attribute as a string', function() {
        const link = fixture('a[href="/foo"][up-preview="foo bar"]')
        const options = up.link.followOptions(link)
        expect(options.preview).toBe('foo bar')
      })

      it('parses an [up-revalidate-preview] attribute as a string', function() {
        const link = fixture('a[href="/foo"][up-revalidate-preview="foo bar"]')
        const options = up.link.followOptions(link)
        expect(options.revalidatePreview).toBe('foo bar')
      })

      it('parses an [up-revalidate-preview] attribute as a boolean', function() {
        const link = fixture('a[href="/foo"][up-revalidate-preview="true"]')
        const options = up.link.followOptions(link)
        expect(options.revalidatePreview).toBe(true)
      })

      it('parses an [up-placeholder] attribute as a string', function() {
        const link = fixture('a[href="/foo"][up-placeholder="loading..."]')
        const options = up.link.followOptions(link)
        expect(options.placeholder).toBe('loading...')
      })

      it('parses an [up-feedback=false] attribute as { feedback: false }', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-feedback="false">label</a>')
        const options = up.link.followOptions(link)
        expect(options.feedback).toBe(false)
      })

      it('parses an [up-late-delay=Number] attribute as a number', function() {
        const link = fixture('a[href="/foo"][up-late-delay=123]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.lateDelay).toBe(123)
      })

      it('parses an [up-late-delay=false] attribute as a boolean', function() {
        const link = fixture('a[href="/foo"][up-late-delay=false]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.lateDelay).toBe(false)
      })

      it('parses an [up-disable] attribute as a selector string', function() {
        const link = fixture('a[href="/foo"][up-disable=".field"]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.disable).toBe('.field')
      })

      it('parses a value-less [up-disable] attribute as a true boolean', function() {
        const link = fixture('a[href="/foo"][up-disable]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.disable).toBe(true)
      })

      it('parses an [up-fail] attribute as a boolean', function() {
        const link = fixture('a[href="/foo"][up-fail="false"]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.fail).toBe(false)
      })

      it('parses an [up-animation] attribute as a string', function() {
        const link = fixture('a[href="/foo"][up-animation="fade-in"]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.animation).toBe('fade-in')
      })

      it('parses an [up-animation=false] attribute as a boolean', function() {
        const link = fixture('a[href="/foo"][up-animation="false"]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.animation).toBe(false)
      })

      it('parses an [up-transition] attribute as a string', function() {
        const link = fixture('a[href="/foo"][up-transition="fade-in"]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.transition).toBe('fade-in')
      })

      it('parses an [up-transition=false] attribute as a boolean', function() {
        const link = fixture('a[href="/foo"][up-transition="false"]')
        up.hello(link)

        const options = up.link.followOptions(link)
        expect(options.transition).toBe(false)
      })

      it('parses an [up-duration] attribute as a number', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-duration="300">label</a>')
        const options = up.link.followOptions(link)
        expect(options.duration).toBe(300)
      })

      it('parses an [up-easing] attribute', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-easing="ease-in-out">label</a>')
        const options = up.link.followOptions(link)
        expect(options.easing).toBe('ease-in-out')
      })

      it('parses an [up-fragment] attribute', function() {
        const [link] = htmlFixtureList('<a up-fragment="#tip-template">label</a>')
        const options = up.link.followOptions(link)
        expect(options.fragment).toBe('#tip-template')
      })

      it('parses an [up-document] attribute', function() {
        const [link] = htmlFixtureList('<a up-document="#page-template">label</a>')
        const options = up.link.followOptions(link)
        expect(options.document).toBe('#page-template')
      })

      it('parses an empty [up-fallback] attribute as { fallback: true }', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-fallback>label</a>')
        const options = up.link.followOptions(link)
        expect(options.fallback).toBe(true)
      })

      it('parses an [up-fallback] attribute with a selector as a string', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-fallback=".fallback">label</a>')
        const options = up.link.followOptions(link)
        expect(options.fallback).toBe('.fallback')
      })

      it('parses an [up-on-loaded] attribute into a function that receives the event', function() {
        window.onLoadedCallback = jasmine.createSpy('onLoaded callback')
        const [link] = htmlFixtureList('<a href="/foo" up-on-loaded="nonce-specs-nonce window.onLoadedCallback(this, event)">label</a>')
        const options = up.link.followOptions(link)
        const event = up.event.build('up:fragment:loaded')

        options.onLoaded(event)

        expect(window.onLoadedCallback).toHaveBeenCalledWith(link, event)
        delete window.onLoadedCallback
      })

      it('parses an [up-on-loaded] attribute that spans multiple lines', function() {
        window.onLoadedCallback = jasmine.createSpy('onLoaded callback')
        const [link] = htmlFixtureList(`
          <a href="/foo" up-on-loaded="nonce-specs-nonce
            window.onLoadedCallback('first line')
            window.onLoadedCallback('second line')
          ">label</a>
        `)
        const options = up.link.followOptions(link)

        options.onLoaded(up.event.build('up:fragment:loaded'))

        expect(window.onLoadedCallback.calls.allArgs()).toEqual([['first line'], ['second line']])
        delete window.onLoadedCallback
      })

      it('parses an [up-on-rendered] attribute into a function that receives the result', function() {
        window.onRenderedCallback = jasmine.createSpy('onRendered callback')
        const [link] = htmlFixtureList('<a href="/foo" up-on-rendered="nonce-specs-nonce window.onRenderedCallback(this, result)">label</a>')
        const options = up.link.followOptions(link)
        const result = new up.RenderResult()

        options.onRendered(result)

        expect(window.onRenderedCallback).toHaveBeenCalledWith(link, result)
        delete window.onRenderedCallback
      })

      it('parses an [up-on-error] attribute into a function that receives the error', function() {
        window.onErrorCallback = jasmine.createSpy('onError callback')
        const [link] = htmlFixtureList('<a href="/foo" up-on-error="nonce-specs-nonce window.onErrorCallback(this, error)">label</a>')
        const options = up.link.followOptions(link)
        const error = new Error('message')

        options.onError(error)

        expect(window.onErrorCallback).toHaveBeenCalledWith(link, error)
        delete window.onErrorCallback
      })

      it('parses an [up-on-opened] attribute into a function that receives the event and layer', function() {
        window.onOpenedCallback = jasmine.createSpy('onOpened callback')
        const [link] = htmlFixtureList('<a href="/foo" up-layer="new" up-on-opened="nonce-specs-nonce window.onOpenedCallback(this, event, layer)">label</a>')
        const options = up.link.followOptions(link)
        const layer = up.layer.root
        const event = up.event.build('up:layer:opened', { layer })

        options.onOpened(event)

        expect(window.onOpenedCallback).toHaveBeenCalledWith(link, event, layer)
        delete window.onOpenedCallback
      })

      it('parses an [up-headers] attribute as a relaxed JSON object', function() {
        const [link] = htmlFixtureList(`<a href="/foo" up-headers="{ 'X-Custom': 'custom-value' }">label</a>`)
        const options = up.link.followOptions(link)
        expect(options.headers).toEqual({ 'X-Custom': 'custom-value' })
      })

      it('parses an [up-params] attribute as a relaxed JSON object', function() {
        const [link] = htmlFixtureList(`<a href="/foo" up-params="{ foo: 'foo-value' }">label</a>`)
        const options = up.link.followOptions(link)
        expect(options.params).toEqual({ foo: 'foo-value' })
      })

      describe('[up-use-data-map]', function() {

        it('parses a relaxed JSON value into a { dataMap } option (not { useDataMap })', function() {
          const link = htmlFixture(`
            <a
              href="/dashboard"
              up-target="#left, #right"
              up-use-data-map="{ '#left': { leftKey: 'leftValue' }, '#right': { rightKey: 'rightValue' } }"
            >
              Link label
            </a>
          `)
          up.hello(link)

          const options = up.link.followOptions(link)
          expect(options.dataMap).toEqual({ '#left': { leftKey: 'leftValue' }, '#right': { rightKey: 'rightValue' } })
        })

        it('returns a missing value if the the attribute is missing', function() {
          const link = fixture('a[href="/foo"][up-follow]')
          up.hello(link)

          const options = up.link.followOptions(link)
          expect(options.dataMap).toBeMissing()
        })

      })

      describe('[up-scroll-map]', function() {

        it('parses a relaxed JSON value', function() {
          const link = htmlFixture(`
            <a
              href="/dashboard"
              up-target="#left, #right"
              up-scroll-map="{ '#left': 'bottom', '#right': 'bottom' }"
            >
              Link label
            </a>
          `)
          up.hello(link)

          const options = up.link.followOptions(link)
          expect(options.scrollMap).toEqual({ '#left': 'bottom', '#right': 'bottom' })
        })

        it('returns a missing value if the the attribute is missing', function() {
          const link = fixture('a[href="/foo"][up-follow]')
          up.hello(link)

          const options = up.link.followOptions(link)
          expect(options.scrollMap).toBeMissing()
        })

      })

      describe('[up-peel]', function() {

        it('parses [up-peel] as true', function() {
          const link = fixture('a[href="/foo"][up-peel]')
          const options = up.link.followOptions(link)
          expect(options.peel).toBe(true)
        })

        it('parses [up-peel=true] as true', function() {
          const link = fixture('a[href="/foo"][up-peel="true"]')
          const options = up.link.followOptions(link)
          expect(options.peel).toBe(true)
        })

        it('parses [up-peel=false] as false', function() {
          const link = fixture('a[href="/foo"][up-peel="false"]')
          const options = up.link.followOptions(link)
          expect(options.peel).toBe(false)
        })

        it('parses [up-peel="accept"] as "accept"', function() {
          const link = fixture('a[href="/foo"][up-peel="accept"]')
          const options = up.link.followOptions(link)
          expect(options.peel).toBe("accept")
        })

        it('parses [up-peel="dismiss"] as "dismiss"', function() {
          const link = fixture('a[href="/foo"][up-peel="dismiss"]')
          const options = up.link.followOptions(link)
          expect(options.peel).toBe("dismiss")
        })

        it('closes the overlay even if an up:layer:dismiss listener prevents it', async function() {
          up.on('up:layer:dismiss', (event) => event.preventDefault())
          makeLayers([
            { target: '.element', content: 'old text in root' },
            { target: '.element', content: 'old text in overlay' },
          ])
          await wait()

          const [link] = htmlFixtureList('<a href="/path" up-target=".element" up-layer="root">link</a>')
          up.layer.current.getContentElement().append(link)

          Trigger.clickSequence(link)
          await wait()

          jasmine.respondWithSelector('.element', { text: 'new text' })
          await wait()

          expect(up.layer.count).toBe(1)
          expect(up.layer.root).toHaveText(/new text/)
        })

      })

      describe('[up-accept-fragment]', function() {

        it('parses as a string', function() {
          const link = fixture('a[href="/foo"][up-accept-fragment="#foo"]')
          const options = up.link.followOptions(link)
          expect(options.acceptFragment).toBe('#foo')
        })

      })

      describe('[up-dismiss-fragment]', function() {

        it('parses as a string', function() {
          const link = fixture('a[href="/foo"][up-dismiss-fragment="#foo"]')
          const options = up.link.followOptions(link)
          expect(options.dismissFragment).toBe('#foo')
        })

      })

      describe('[up-accept-location]', function() {

        it('parses as a string', function() {
          const [link] = htmlFixtureList('<a href="/foo" up-accept-location="/users/$id">label</a>')
          const options = up.link.followOptions(link)
          expect(options.acceptLocation).toBe('/users/$id')
        })

      })

      describe('[up-dismiss-location]', function() {

        it('parses as a string', function() {
          const [link] = htmlFixtureList('<a href="/foo" up-dismiss-location="/users">label</a>')
          const options = up.link.followOptions(link)
          expect(options.dismissLocation).toBe('/users')
        })

      })

      describe('[up-accept-event]', function() {

        it('parses as a string', function() {
          const [link] = htmlFixtureList('<a href="/foo" up-accept-event="user:created">label</a>')
          const options = up.link.followOptions(link)
          expect(options.acceptEvent).toBe('user:created')
        })

      })

      describe('[up-dismiss-event]', function() {

        it('parses as a string', function() {
          const [link] = htmlFixtureList('<a href="/foo" up-dismiss-event="user:canceled">label</a>')
          const options = up.link.followOptions(link)
          expect(options.dismissEvent).toBe('user:canceled')
        })

      })

      it('parses an [up-context] attribute as a relaxed JSON object', function() {
        const [link] = htmlFixtureList(`<a href="/foo" up-layer="new" up-context="{ project: 'Hosting 2021' }">label</a>`)
        const options = up.link.followOptions(link)
        expect(options.context).toEqual({ project: 'Hosting 2021' })
      })

      it('parses an [up-size] attribute', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-layer="new" up-size="large">label</a>')
        const options = up.link.followOptions(link)
        expect(options.size).toBe('large')
      })

      it('parses an [up-class] attribute', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-layer="new" up-class="warning">label</a>')
        const options = up.link.followOptions(link)
        expect(options.class).toBe('warning')
      })

      it('parses an [up-position] attribute', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-layer="new popup" up-position="right">label</a>')
        const options = up.link.followOptions(link)
        expect(options.position).toBe('right')
      })

      it('parses an [up-align] attribute', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-layer="new popup" up-align="top">label</a>')
        const options = up.link.followOptions(link)
        expect(options.align).toBe('top')
      })

      it("parses an [up-flip] attribute as 'auto' or a boolean", function() {
        const [autoLink, noFlipLink, flipLink] = htmlFixtureList(`
          <a href="/foo" up-layer="new popup" up-flip="auto">label</a>
          <a href="/foo" up-layer="new popup" up-flip="false">label</a>
          <a href="/foo" up-layer="new popup" up-flip>label</a>
        `)
        expect(up.link.followOptions(autoLink).flip).toBe('auto')
        expect(up.link.followOptions(noFlipLink).flip).toBe(false)
        // Popups treat true like 'auto'.
        expect(up.link.followOptions(flipLink).flip).toBe(true)
      })

      it('parses an [up-mode] attribute', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-layer="new" up-mode="drawer">label</a>')
        const options = up.link.followOptions(link)
        expect(options.mode).toBe('drawer')
      })

      it('parses an [up-dismissible] attribute as boolean or string', function() {
        const [falseLink, stringLink] = htmlFixtureList(`
          <a href="/foo" up-layer="new" up-dismissible="false">label</a>
          <a href="/foo" up-layer="new" up-dismissible="button key">label</a>
        `)
        expect(up.link.followOptions(falseLink).dismissible).toBe(false)
        expect(up.link.followOptions(stringLink).dismissible).toBe('button key')
      })

      it('parses [up-close-animation], [up-close-easing] and [up-close-duration] attributes', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-layer="new" up-close-animation="fade-out" up-close-easing="linear" up-close-duration="300">label</a>')
        const options = up.link.followOptions(link)
        expect(options.closeAnimation).toBe('fade-out')
        expect(options.closeEasing).toBe('linear')
        expect(options.closeDuration).toBe(300)
      })

      it('parses an [up-base-layer] attribute', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-layer="new" up-base-layer="root">label</a>')
        const options = up.link.followOptions(link)
        expect(options.baseLayer).toBe('root')
      })

      if (up.migrate.loaded) {
        it('parses an [up-reset-scroll] attribute as { scroll: "top" }', function() {
          const link = fixture('a[href="/foo"][up-reset-scroll]')
          up.hello(link)

          const options = up.link.followOptions(link)
          expect(options.scroll).toBe('top')
        })

        it('parses an [up-restore-scroll] attribute as { scroll: "restore" }', function() {
          const link = fixture('a[href="/foo"][up-restore-scroll]')
          up.hello(link)

          const options = up.link.followOptions(link)
          expect(options.scroll).toBe('restore')
        })

        it('parses an [up-reveal=false] attribute as { scroll: false }', function() {
          const link = fixture('a[href="/foo"][up-reveal=false]')
          up.hello(link)

          const options = up.link.followOptions(link)
          expect(options.scroll).toBe(false)
        })

        it('parses an [up-bad-response-time=Number] attribute as { lateDelay: Number }', function() {
          const link = fixture('a[href="/foo"][up-bad-response-time=123]')
          up.hello(link)

          const options = up.link.followOptions(link)
          expect(options.lateDelay).toBe(123)
        })

        describe('[up-dismissable]', function() {

          it('parses into { dismissible }', function() {
            const link = fixture('a[href="/foo"][up-layer="new"][up-dismissable="key"]')
            up.hello(link)

            const options = up.link.followOptions(link)
            expect(options.dismissible).toBe('key')
          })

        })

      }
    })

    describe('up.internal.shouldHandleClick', function() {

      const buildEvent = function(target, attrs) {
        const event = Trigger.createMouseEvent('mousedown', attrs)
        // Cannot change event.target on a native event property, but we can with Object.defineProperty()
        Object.defineProperty(event, 'target', { get() { return target } })
        return event
      }

      it("returns true when the given event's target is the given link itself", function() {
        const $link = $fixture('a[href="/foo"]')
        const event = buildEvent($link[0])
        expect(up.internal.shouldHandleClick(event, $link[0])).toBe(true)
      })

      it("returns true when the given event's target is a non-link child of the given link", function() {
        const $link = $fixture('a[href="/foo"]')
        const $span = $link.affix('span')
        const event = buildEvent($span[0])
        expect(up.internal.shouldHandleClick(event, $link[0])).toBe(true)
      })

      it("returns false when the given event's target is a child link of the given link (think [up-expand])", function() {
        const $link = $fixture('div[up-href="/foo"]')
        const $childLink = $link.affix('a[href="/bar"]')
        const event = buildEvent($childLink[0])
        expect(up.internal.shouldHandleClick(event, $link[0])).toBe(false)
      })

      it("returns false when the given event's target is a child input of the given link (think [up-expand])", function() {
        const $link = $fixture('div[up-href="/foo"]')
        const $childInput = $link.affix('input[type="text"]')
        const event = buildEvent($childInput[0])
        expect(up.internal.shouldHandleClick(event, $link[0])).toBe(false)
      })
    })

    describe('up.link.makeFollowable', function() {

      it("adds [up-follow] to a link that wouldn't otherwise be handled by Unpoly", function() {
        const $link = $fixture('a[href="/path"]').text('label')
        up.link.makeFollowable($link[0])
        expect($link.attr('up-follow')).toEqual('')
      })

      it("does not add [up-follow] to a link that is already [up-target]", function() {
        const $link = $fixture('a[href="/path"][up-target=".target"]').text('label')
        up.link.makeFollowable($link[0])
        expect($link.attr('up-follow')).toBeMissing()
      })
    })

    describe('up.link.isFollowable', function() {

      it('returns true for an [up-target] link', function() {
        const link = fixture('a[href="/foo"][up-target=".target"]')
        up.hello(link)
        expect(up.link.isFollowable(link)).toBe(true)
      })

      it('returns true for an a[up-fragment] link without [href]', function() {
        const [link] = htmlFixtureList('<a up-fragment="#tip-template">label</a>')
        expect(up.link.isFollowable(link)).toBe(true)
      })

      it('returns true for an [up-transition] link', function() {
        const [link] = htmlFixtureList('<a href="/foo" up-transition="cross-fade">label</a>')
        expect(up.link.isFollowable(link)).toBe(true)
      })

      it('returns true for an [up-follow] link', function() {
        const link = fixture('a[href="/foo"][up-follow]')
        up.hello(link)
        expect(up.link.isFollowable(link)).toBe(true)
      })

      it('returns true for an [up-layer] link', function() {
        const $link = $fixture('a[href="/foo"][up-layer="modal"]')
        up.hello($link)
        expect(up.link.isFollowable($link)).toBe(true)
      })

      it('returns true for an [up-follow] link', function() {
        const $link = $fixture('a[href="/foo"][up-follow]')
        up.hello($link)
        expect(up.link.isFollowable($link)).toBe(true)
      })

      it('returns true for an [up-preload] link', function() {
        const $link = $fixture('a[href="/foo"][up-preload]')
        up.hello($link)
        expect(up.link.isFollowable($link)).toBe(true)
      })

      if (up.migrate.loaded) {
        it('returns true for an [up-instant][href] link', function() {
          const $link = $fixture('a[href="/foo"][up-instant]')
          up.hello($link)
          expect(up.link.isFollowable($link)).toBe(true)
        })

        it('returns true for a faux [up-instant][up-href] link', function() {
          const $link = $fixture('span[up-href="/foo"][up-instant]')
          up.hello($link)
          expect(up.link.isFollowable($link)).toBe(true)
        })
      } else {
        it('returns false for an [up-instant] link (because we also have a[up-emit][up-instant])', function() {
          const $link = $fixture('a[href="/foo"][up-instant]')
          up.hello($link)
          expect(up.link.isFollowable($link)).toBe(false)
        })
      }

      if (up.migrate.loaded) {
        it('returns true for an [up-modal] link', function() {
          const $link = $fixture('a[href="/foo"][up-modal=".target"]')
          up.hello($link)
          expect(up.link.isFollowable($link)).toBe(true)
        })

        it('returns true for an [up-popup] link', function() {
          const $link = $fixture('a[href="/foo"][up-popup=".target"]')
          up.hello($link)
          expect(up.link.isFollowable($link)).toBe(true)
        })

        it('returns true for an [up-drawer] link', function() {
          const $link = $fixture('a[href="/foo"][up-drawer=".target"]')
          up.hello($link)
          expect(up.link.isFollowable($link)).toBe(true)
        })
      }

      if (up.migrate.loaded) {
        it('returns true for an [up-target] span with [up-href]', function() {
          const $link = $fixture('span[up-href="/foo"][up-target=".target"]')
          up.hello($link)
          expect(up.link.isFollowable($link)).toBe(true)
        })
      }

      it('returns false if the given link will be handled by the browser', function() {
        const $link = $fixture('a[href="/foo"]')
        up.hello($link)
        expect(up.link.isFollowable($link)).toBe(false)
      })

      it('returns false if the given link will be handled by Rails UJS', function() {
        const $link = $fixture('a[href="/foo"][data-method="put"]')
        up.hello($link)
        expect(up.link.isFollowable($link)).toBe(false)
      })

      it('returns true if the given link matches a custom up.link.config.followSelectors', function() {
        const link = fixture('a.hyperlink[href="/foo"]')
        up.link.config.followSelectors.push('.hyperlink')
        expect(up.link.isFollowable(link)).toBe(true)
      })

      it('returns false if the given link matches a custom up.link.config.followSelectors, but also has [up-follow=false]', function() {
        const link = fixture('a.hyperlink[href="/foo"][up-follow="false"]')
        up.link.config.followSelectors.push('.hyperlink')
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns false for a link with a [href] to another host ("cross origin")', function() {
        const link = fixture('a[up-follow][href="https://other-host/path"]')
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns true for a link with a [href] to this host when it also includes this port explicitly', function() {
        const link = fixture(`a[up-follow][href=//${location.hostname}:${location.port}/path]`)
        expect(up.link.isFollowable(link)).toBe(true)
      })

      it('returns false for a link with a [href] to this host, but another port', function() {
        const link = fixture(`a[up-follow][href=//${location.hostname}:97334/path]`)
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns false for a link with a [up-href] to another host', function() {
        const link = fixture('a[up-follow][href="/path"][up-href="https://other-host/path"]')
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns true for a link with a [up-href] to a fully qualified URL on this host', function() {
        const link = fixture(`a[up-follow][href='/path'][up-href=//${location.host}/path]`)
        expect(up.link.isFollowable(link)).toBe(true)
      })

      it('returns false for a link with a [up-href] to this host, but another port', function() {
        const link = fixture(`a[up-follow][href='/path'][up-href=//${location.host}:97334/path]`)
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns false for an #anchor link without a path, even if the link has [up-follow]', function() {
        const link = fixture('a[up-follow][href="#details"]')
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns true for an #anchor link with a path', function() {
        const link = fixture('a[up-follow][href="/other/page#details"]')
        expect(up.link.isFollowable(link)).toBe(true)
      })

      it('returns false for a link with a "javascript:..." [href] attribute, even if the link has [up-follow]', function() {
        const link = fixture('a[up-follow][href="javascript:foo()"]')
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns false for a link with [up-follow] that also matches up.link.config.noFollowSelectors', function() {
        up.link.config.noFollowSelectors.push('.foo')
        const link = fixture('a.foo[up-follow][href="/foo"]')
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns false for an [href="#"] link', function() {
        const link = fixture('a[href="#"]')
        expect(up.link.isFollowable(link)).toBe(false)
      })

      it('returns true for an [href="#"] link that updates local content', function() {
        const link = fixture('a[href="#"][up-content="foo"]')
        expect(up.link.isFollowable(link)).toBe(true)
      })
    })

    describe('up.link.isSafe()', function() {

      it('returns whether the link will be followed with a safe HTTP method', function() {
        const [getLink, postLink, deleteLink] = htmlFixtureList(`
          <a href="/path">GET</a>
          <a href="/path" up-method="post">POST</a>
          <a href="/path" data-method="delete">DELETE</a>
        `)

        expect(up.link.isSafe(getLink)).toBe(true)
        expect(up.link.isSafe(postLink)).toBe(false)
        expect(up.link.isSafe(deleteLink)).toBe(false)
      })
    })

    describe('up.link.preload()', function() {

      beforeEach(function() {
        this.requestTarget = () => jasmine.lastRequest().requestHeaders['X-Up-Target']
      })

      it("loads and caches the given link's destination", async function() {
        fixture('.target')
        const link = fixture('a[href="/path"][up-target=".target"]')

        up.link.preload(link)

        await wait()

        expect({
          url: '/path',
          target: '.target',
          failTarget: 'default-fallback',
          origin: link
        }).toBeCached()
      })

      it('makes no request with up.network.config.cacheEnabled = false', async function() {
        up.network.config.cacheEnabled = false
        const [link] = htmlFixtureList('<a href="/path" up-target="#target">label</a>')

        await expectAsync(up.link.preload(link)).toBeResolved()

        expect(jasmine.Ajax.requests.count()).toBe(0)
      })

      it('accepts options that overrides those options that were parsed from the link', async function() {
        fixture('.target')
        const link = fixture('a[href="/path"][up-target=".target"]')
        up.link.preload(link, { url: '/options-path' })

        await wait()

        expect({
          url: '/options-path',
          target: '.target',
          failTarget: 'default-fallback',
          origin: link
        }).toBeCached()
      })

      it('does not dispatch another request for a link that is currently loading', async function() {
        const link = fixture('a[href="/path"][up-target=".target"]')
        up.follow(link)

        await wait()

        expect(jasmine.Ajax.requests.count()).toBe(1)

        up.link.preload(link)

        await wait()

        expect(jasmine.Ajax.requests.count()).toBe(1)
      })

      it('does not update fragments for a link with local content (bugfix)', async function() {
        const target = fixture('.target', { text: 'old text' })
        const link = fixture('a[up-content="new text"][up-target=".target"]')

        up.link.preload(link)

        await wait()

        expect('.target').toHaveText('old text')
      })

      it('does not call an { onRendered } callback', async function() {
        const onRendered = jasmine.createSpy('{ onRendered } callback')
        fixture('.target')
        const link = fixture('a[up-href="/path"][up-target=".target"]')

        const promise = up.link.preload(link, { onRendered })

        await wait()

        jasmine.respondWithSelector('.target')

        await expectAsync(promise).toBeResolved()

        expect(onRendered).not.toHaveBeenCalled()
      })

      it('emits a preventable up:link:preload event', async function() {
        const [link] = htmlFixtureList('<a href="/path" up-target=".target">label</a>')
        const listener = jasmine.createSpy('up:link:preload listener').and.callFake((event) => event.preventDefault())
        up.on('up:link:preload', listener)

        const promise = up.link.preload(link)
        await wait()

        expect(listener).toHaveBeenCalledWith(jasmine.objectContaining({ target: link }), jasmine.anything(), jasmine.anything())
        expect(jasmine.Ajax.requests.count()).toBe(0)
        await expectAsync(promise).toBeRejectedWith(jasmine.any(up.Aborted))
      })

      it('allows up:link:preload listeners to mutate event.renderOptions', async function() {
        const [link] = htmlFixtureList('<a href="/path" up-target=".target">label</a>')
        up.on('up:link:preload', (event) => event.renderOptions.headers = { 'Custom-Header': 'custom-value' })

        up.link.preload(link)
        await wait()

        expect(jasmine.lastRequest().requestHeaders['Custom-Header']).toBe('custom-value')
      })

      it('sends a { background: true } request', async function() {
        const requestSpy = up.request.mock().and.callThrough()
        const [link] = htmlFixtureList('<a href="/path" up-target=".target">label</a>')

        up.link.preload(link)
        await wait()

        expect(requestSpy).toHaveBeenCalledWith(jasmine.objectContaining({ background: true }))
      })

      it('rejects without making a request for a link with an unsafe method', async function() {
        const [link] = htmlFixtureList('<a href="/path" up-method="post" up-target="#target">label</a>')

        await expectAsync(up.link.preload(link)).toBeRejectedWith(jasmine.any(up.Error))

        expect(jasmine.Ajax.requests.count()).toBe(0)
      })

      it('rejects without making a request or loading a new page for a link with a cross-origin [href]', async function() {
        const loadPage = up.network.loadPage.mock()
        const [link] = htmlFixtureList('<a href="https://other-domain.tld/path" up-target="#target">label</a>')

        const promise = up.link.preload(link)
        await wait()

        expect(loadPage).not.toHaveBeenCalled()
        expect(jasmine.Ajax.requests.count()).toBe(0)
        await expectAsync(promise).toBeRejectedWith(jasmine.objectContaining({ name: 'up.Error', message: jasmine.stringContaining('Will not preload') }))
      })

      it('rejects without making a request or loading a new page when a cross-origin { url } is given', async function() {
        const loadPage = up.network.loadPage.mock()
        const [link] = htmlFixtureList('<a href="/path" up-target="#target">label</a>')

        const promise = up.link.preload(link, { url: 'https://other-domain.tld/path' })
        await wait()

        expect(loadPage).not.toHaveBeenCalled()
        expect(jasmine.Ajax.requests.count()).toBe(0)
        await expectAsync(promise).toBeRejectedWith(jasmine.objectContaining({ name: 'up.Error', message: jasmine.stringContaining('Will not preload') }))
      })

      describeFallback('canPushState', function() {

        it('rejects without making a request or loading a new page for a link that updates history', async function() {
          up.history.config.enabled = true
          const loadPage = up.network.loadPage.mock()
          const [link] = htmlFixtureList('<a href="/path" up-target="#target" up-history="true">label</a>')

          const promise = up.link.preload(link)
          await wait()

          expect(loadPage).not.toHaveBeenCalled()
          expect(jasmine.Ajax.requests.count()).toBe(0)
          await expectAsync(promise).toBeRejectedWith(jasmine.objectContaining({ name: 'up.Error', message: jasmine.stringContaining('Will not preload') }))
        })

      })

      it('preloads a link with [up-preload=false]', async function() {
        const [link] = htmlFixtureList('<a href="/path" up-preload="false" up-target="#target">label</a>')

        up.link.preload(link)
        await wait()

        expect(jasmine.Ajax.requests.count()).toBe(1)
        expect(jasmine.lastRequest().url).toMatchURL('/path')
      })

      describe('for an [up-target] link', function() {

        it('includes the [up-target] selector as an X-Up-Target header if the targeted element is currently on the page', async function() {
          fixture('.target')
          const link = fixture('a[href="/path"][up-target=".target"]')
          up.link.preload(link)

          await wait()

          expect(this.requestTarget()).toEqual('.target')
        })

        it('replaces the [up-target] selector as with a fallback and uses that as an X-Up-Target header if the targeted element is not currently on the page', async function() {
          const link = fixture('a[href="/path"][up-target=".target"]')
          up.link.preload(link)

          await wait()

          // The default fallback would usually be `body`, but in Jasmine specs we change
          // it to protect the test runner during failures.
          expect(this.requestTarget()).toEqual('default-fallback')
        })
      })

      describe('for a link opening a new layer', function() {

        beforeEach(function() {
          up.motion.config.enabled = false
        })

        it('includes the selector as an X-Up-Target header and does not replace it with a fallback, since the layer frame always exists', async function() {
          const link = fixture('a[href="/path"][up-target=".target"][up-layer="new"]')
          up.hello(link)

          up.link.preload(link)

          await wait()

          expect(this.requestTarget()).toEqual('.target')
        })

        it('does not create layer elements', async function() {
          const link = fixture('a[href="/path"][up-target=".target"][up-layer="new modal"]')
          up.hello(link)

          up.link.preload(link)

          await wait()

          expect('up-modal').not.toBeAttached()
        })

        it('does not emit an up:layer:open event', async function() {
          const link = fixture('a[href="/path"][up-target=".target"][up-layer="new modal"]')
          up.hello(link)
          const openListener = jasmine.createSpy('listener')
          up.on('up:layer:open', openListener)

          up.link.preload(link)

          await wait()

          expect(openListener).not.toHaveBeenCalled()
        })

        it('does not close a currently open overlay', async function() {
          const link = fixture('a[href="/path"][up-target=".target"][up-layer="new modal"]')
          up.hello(link)
          const closeListener = jasmine.createSpy('listener')
          up.on('up:layer:dismiss', closeListener)

          up.layer.open({ mode: 'modal', fragment: '<div class="content">Modal content</div>' })

          await wait()

          expect('up-modal .content').toBeAttached()

          up.link.preload(link)

          await wait()

          expect('up-modal .content').toBeAttached()
          expect(closeListener).not.toHaveBeenCalled()

          up.layer.dismiss()

          await wait()

          expect('up-modal .content').not.toBeAttached()
          expect(closeListener).toHaveBeenCalled()
        })

        it('does not prevent the opening of other overlays while the request is still pending', async function() {
          const link = fixture('a[href="/path"][up-target=".target"][up-layer="new modal"]')
          up.hello(link)
          up.link.preload(link)

          await wait()

          expect(jasmine.Ajax.requests.count()).toBe(1)

          up.layer.open({ mode: 'modal', fragment: '<div class="content">Modal content</div>' })

          await wait()

          expect('up-modal .content').toBeAttached()
        })

        it('calls up.request() with a { background: true } option', async function() {
          const requestSpy = up.request.mock().and.callThrough()

          const $link = $fixture('a[href="/path"][up-target=".target"][up-layer="new modal"]')
          up.hello($link)
          up.link.preload($link)

          await wait()

          expect(requestSpy).toHaveBeenCalledWith(jasmine.objectContaining({ background: true }))
        })
      })

      describe('aborting', function() {

        it('is not abortable by default', async function() {
          const link = fixture('a[href="/path"][up-target=".target"]')
          up.link.preload(link)

          await wait()

          expect(up.network.isBusy()).toBe(true)

          up.fragment.abort()

          await wait()

          expect(up.network.isBusy()).toBe(true)
        })

        it('is abortable with { abortable: true }', async function() {
          const link = fixture('a[href="/path"][up-target=".target"]')
          const preloadJob = up.link.preload(link, { abortable: true })

          await wait()

          expect(up.network.isBusy()).toBe(true)

          up.fragment.abort()

          await expectAsync(preloadJob).toBeRejectedWith(jasmine.any(up.Aborted))

          expect(up.network.isBusy()).toBe(false)
        })

        it('does not abort other follow requests for the same target', async function() {
          const link1 = fixture('a[href="/path1"][up-target=".target"]')
          const link2 = fixture('a[href="/path2"][up-target=".target"]')

          up.link.follow(link1)
          await wait()

          expect(jasmine.Ajax.requests.count()).toBe(1)

          const preloadJob = up.link.preload(link2)
          await wait()

          expect(jasmine.Ajax.requests.count()).toBe(2)
        })

        it('does not abort other preload requests for the same target', async function() {
          const link1 = fixture('a[href="/path1"][up-target=".target"]')
          const link2 = fixture('a[href="/path2"][up-target=".target"]')

          up.link.preload(link1)
          await wait()

          expect(jasmine.Ajax.requests.count()).toBe(1)

          const preloadJob = up.link.preload(link2)
          await wait()

          expect(jasmine.Ajax.requests.count()).toBe(2)
        })
      })
    })

    describe('up.deferred.load()', function() {

      it('loads a partial that deferred loading to the user with [up-defer="manual"]', async function() {
        const partial = fixture('a#slow[href="/slow-path"][up-defer="manual"]')
        up.hello(partial)

        await wait()

        expect(jasmine.Ajax.requests.count()).toEqual(0)

        up.deferred.load(partial)

        await wait()

        expect(jasmine.Ajax.requests.count()).toEqual(1)
        expect(jasmine.lastRequest().url).toMatchURL('/slow-path')
        expect(jasmine.lastRequest().requestHeaders['X-Up-Target']).toBe('#slow')

        jasmine.respondWithSelector('#slow', { text: 'partial content' })

        await wait()

        expect('#slow').toHaveText('partial content')
      })

      it('rejects with an up.RenderResult when the server responds with an error status', async function() {
        const [placeholder] = htmlFixtureList('<a id="slow" href="/slow-path" up-defer="manual">fallback</a>')
        up.hello(placeholder)

        const job = up.deferred.load(placeholder)
        await wait()

        jasmine.respondWithSelector('#slow', { status: 500, text: 'error page' })

        await expectAsync(job).toBeRejectedWith(jasmine.any(up.RenderResult))
        expect('#slow').toHaveText('fallback')
      })

      it('returns an up.RenderJob that resolves with the render pass', async function() {
        const [placeholder] = htmlFixtureList('<a id="slow" href="/slow-path" up-defer="manual"></a>')
        up.hello(placeholder)

        const job = up.deferred.load(placeholder)

        expect(job).toEqual(jasmine.any(up.RenderJob))
        await wait()

        jasmine.respondWithSelector('#slow', { text: 'partial content' })

        await expectAsync(job).toBeResolvedTo(jasmine.any(up.RenderResult))
        const result = await job
        expect(result.fragments).toEqual([document.querySelector('#slow')])
      })

      it('uses the given options over attributes parsed from the placeholder', async function() {
        const [placeholder, _other] = htmlFixtureList(`
          <a id="slow" href="/slow-path" up-target="#slow" up-defer="manual">placeholder</a>
          <div id="other">old other</div>
        `)
        up.hello(placeholder)

        up.deferred.load(placeholder, { url: '/other-path', target: '#other' })
        await wait()

        expect(jasmine.lastRequest().url).toMatchURL('/other-path')
        expect(jasmine.lastRequest().requestHeaders['X-Up-Target']).toBe('#other')
      })
    })
  })

  describe('HTML', function() {

    require('./link_target_spec')

    require('./link_follow_attr_spec')

    if (up.migrate.loaded) {

      describe('[up-dash]', function() {

        it("is a shortcut for [up-preload], [up-instant] and [up-target], using [up-dash]'s value as [up-target]", function() {
          const $link = $fixture('a[href="/path"][up-dash=".target"]').text('label')
          up.hello($link)
          expect($link.attr('up-preload')).toEqual('')
          expect($link.attr('up-instant')).toEqual('')
          expect($link.attr('up-target')).toEqual('.target')
        })

        it('sets [up-follow] instead of [up-target] if no target is given (bugfix)', function() {
          const link = fixture('a[href="/path"][up-dash]', { text: 'label' })
          up.hello(link)

          expect(link).not.toHaveAttribute('up-target')
          expect(link).toHaveAttribute('up-follow')
        })

        it("removes the [up-dash] attribute when it's done", function() {
          const $link = $fixture('a[href="/path"]').text('label')
          up.hello($link)
          expect($link.attr('up-dash')).toBeMissing()
        })
      })

      describe('legacy [up-instant] links', function() {

        it('warns about a link with only [href] and [up-instant]', function() {
          const warnSpy = spyOn(up.migrate, 'warn')
          const link = fixture('a[href="/path"][up-instant]')
          up.hello(link)
          expect(warnSpy).toHaveBeenCalledWith(jasmine.stringContaining('Following links with only [up-instant] has been deprecated'), link)
        })

        it('does not warn about an [up-instant] link that also has [up-follow]', function() {
          const warnSpy = spyOn(up.migrate, 'warn')
          const link = fixture('a[href="/path"][up-follow][up-instant]')
          up.hello(link)
          expect(warnSpy).not.toHaveBeenCalled()
        })

        it('does not warn about an [up-instant] link that also has [up-target]', function() {
          const warnSpy = spyOn(up.migrate, 'warn')
          const link = fixture('a[href="/path"][up-target=".target"][up-instant]')
          up.hello(link)
          expect(warnSpy).not.toHaveBeenCalled()
        })
      })

      describe('up.link.config.preloadEnabled', function() {

        it('prevents preloading when set to false (deprecated)', function() {
          const warnSpy = up.migrate.warn.mock()
          const link = fixture('a[href="/path"][up-preload]')
          up.link.config.preloadEnabled = false

          const event = up.emit(link, 'up:link:preload')

          expect(event.defaultPrevented).toBe(true)
          expect(warnSpy).toHaveBeenCalledWith(jasmine.stringContaining('up.link.config.preloadEnabled has been removed'))
        })

        it('is restored to true by up.framework.reset() without a warning', function() {
          up.link.config.preloadEnabled = false
          const warnSpy = up.migrate.warn.mock()

          up.internal.emitReset()

          expect(warnSpy).not.toHaveBeenCalled()
          const link = fixture('a[href="/path"][up-preload]')
          const event = up.emit(link, 'up:link:preload')
          expect(event.defaultPrevented).toBe(false)
        })
      })

      describe('legacy [up-solo], [up-reset-scroll] and [up-restore-scroll] attributes', function() {
        const cases = [
          ['up-solo', '', 'up-abort', 'all'],
          ['up-solo', 'true', 'up-abort', 'all'],
          ['up-solo', 'false', 'up-abort', 'false'],
          ['up-solo', '/pattern/*', 'up-abort', 'target'],
          ['up-reset-scroll', '', 'up-scroll', 'top'],
          ['up-reset-scroll', 'true', 'up-scroll', 'top'],
          ['up-reset-scroll', 'false', 'up-scroll', 'false'],
          ['up-restore-scroll', '', 'up-scroll', 'restore'],
          ['up-restore-scroll', 'true', 'up-scroll', 'restore'],
          ['up-restore-scroll', 'false', 'up-scroll', 'false'],
        ]

        for (let [oldAttr, oldValue, newAttr, newValue] of cases) {
          it(`replaces [${oldAttr}="${oldValue}"] with [${newAttr}="${newValue}"] and names the link in the warning`, function() {
            const warnSpy = up.migrate.warn.mock()
            const link = fixture('a[href="/path"][up-follow]', { [oldAttr]: oldValue })
            up.hello(link)

            expect(link).toHaveAttribute(newAttr, newValue)
            expect(warnSpy).toHaveBeenCalledWith(jasmine.stringContaining('(found in %o)'), link)
          })
        }
      })

      describe('legacy [up-reveal] attribute', function() {

        it('is replaced with [up-scroll="target"] for an empty value', function() {
          const warnSpy = up.migrate.warn.mock()
          const link = fixture('a[href="/path"][up-follow][up-reveal]')
          up.hello(link)

          expect(link).toHaveAttribute('up-scroll', 'target')
          expect(warnSpy).toHaveBeenCalled()
        })

        it('is replaced with [up-scroll] for a selector value', function() {
          const warnSpy = up.migrate.warn.mock()
          const link = fixture('a[href="/path"][up-follow][up-reveal=".element"]')
          up.hello(link)

          expect(link).toHaveAttribute('up-scroll', '.element')
          expect(up.link.followOptions(link).scroll).toBe('.element')
          expect(up.internal.sprintf(...warnSpy.calls.argsFor(0))).toContain('Attribute [up-reveal=".element"] has been replaced with [up-scroll=".element"]')
        })
      })

      describe('legacy [up-href] elements without [up-follow]', function() {

        it('warns once', function() {
          const warnSpy = spyOn(up.migrate, 'warn')
          const element = fixture('span[up-href="/path"]')
          up.hello(element)
          expect(warnSpy).toHaveBeenCalledOnceWith(jasmine.stringContaining('Following links with only [up-href] has been deprecated'), element)
        })

        it('sets [up-follow], making the link clickable and followable', async function() {
          fixture('main', { text: 'old text' })
          const warnSpy = spyOn(up.migrate, 'warn')
          const [link] = htmlFixtureList('<a up-href="/foo">label</a>')
          up.hello(link)

          expect(warnSpy).toHaveBeenCalledOnceWith(jasmine.stringContaining('Following links with only [up-href] has been deprecated'), link)
          expect(link).toHaveAttribute('up-follow', '')
          expect(link).toHaveAttribute('up-clickable')
          expect(link).toBeKeyboardFocusable()

          Trigger.clickSequence(link)
          await wait()

          expect(jasmine.lastRequest().url).toMatchURL('/foo')
        })

        it('does not warn about an [up-back] link, which Unpoly builds with an [up-href]', async function() {
          up.history.config.enabled = true
          up.history.push('/path1')
          up.history.push('/path2')
          fixture('main', { text: 'old text' })
          const warnSpy = spyOn(up.migrate, 'warn')
          const link = fixture('a[href="/path3"][up-back]', { text: 'back' })
          up.hello(link)

          expect(warnSpy).not.toHaveBeenCalled()
          expect(link).toBeFollowable()

          Trigger.clickSequence(link)
          await wait()

          expect(jasmine.lastRequest().url).toMatchURL('/path1')
        })

        it('does not warn about an [up-back] link that is already followable through another attribute', function() {
          up.history.config.enabled = true
          up.history.push('/path1')
          up.history.push('/path2')
          const warnSpy = spyOn(up.migrate, 'warn')
          const [link] = htmlFixtureList('<a href="/path3" up-back up-target="#target">back</a>')
          up.hello(link)

          expect(warnSpy).not.toHaveBeenCalled()
          expect(link).toBeFollowable()
        })

        it('does not warn about a link that is already followable through another attribute', function() {
          const warnSpy = spyOn(up.migrate, 'warn')
          const [link] = htmlFixtureList('<a up-href="/path" up-target="#target">label</a>')
          up.hello(link)

          expect(warnSpy).not.toHaveBeenCalled()
          expect(link).toBeFollowable()
        })

        it('does not warn about an element that the app passes to up.link.makeFollowable()', function() {
          const warnSpy = spyOn(up.migrate, 'warn')
          const element = fixture('span[up-href="/path"]')
          up.link.makeFollowable(element)
          up.hello(element)

          expect(warnSpy).not.toHaveBeenCalled()
          expect(element).toHaveAttribute('up-follow')
        })
      })
    }

    describe('[up-expand]', function() {

      it('makes the element followable to the same destination as the first contained link', async function() {
        up.fragment.config.mainTargets = ['main']
        htmlFixtureList('<main>old text</main>')
        const [area] = htmlFixtureList(`
          <div up-expand>
            <a href="/path" up-follow>label</a>
          </div>
        `)
        up.hello(area)

        expect(area).toBeFollowable()

        Trigger.clickSequence(area)

        await wait()

        expect(jasmine.lastRequest().url).toMatchURL('/path')
        expect(jasmine.lastRequest().requestHeaders['X-Up-Target']).toBe('main')

        jasmine.respondWithSelector('main', { text: 'new text' })

        await wait()

        expect('main').toHaveText('new text')
      })

      describe('feedback classes', function() {

        it('marks both [up-expand] container and first link as .up-active when the first link is clicked', async function() {
          let [container, link1, link2, target] = htmlFixtureList(`
            <div up-expand>
              <a href="/path1" up-target="#target">link1</a>
              <a href="/path2" up-target="#target">link2</a>
             </div>
             <div id="target">target</div>
          `)
          up.hello(container)

          Trigger.clickSequence(link1)

          expect(link1).toHaveClass('up-active')
          expect(link2).not.toHaveClass('up-active')
          expect(container).toHaveClass('up-active')
          expect(target).toHaveClass('up-loading')
        })

        it('marks both [up-expand] container and first link as .up-active when the container is clicked', async function() {
          let [container, link1, link2, target] = htmlFixtureList(`
            <div up-expand>
              <a href="/path1" up-target="#target">link1</a>
              <a href="/path2" up-target="#target">link2</a>
             </div>
             <div id="target">target</div>
          `)
          up.hello(container)

          Trigger.clickSequence(container)

          expect(link1).toHaveClass('up-active')
          expect(link2).not.toHaveClass('up-active')
          expect(container).toHaveClass('up-active')
          expect(target).toHaveClass('up-loading')
        })

        it('marks the [up-expand] container as active if a child of the link was clicked', async function() {
          let [container, link1, link1Child, link2, target] = htmlFixtureList(`
            <div up-expand>
              <a href="/path1" up-target="#target"><span>link1</span></a>
              <a href="/path2" up-target="#target">link2</a>
             </div>
             <div id="target">target</div>
          `)
          up.hello(container)

          Trigger.clickSequence(link1Child)

          expect(link1).toHaveClass('up-active')
          expect(link2).not.toHaveClass('up-active')
          expect(container).toHaveClass('up-active')
          expect(target).toHaveClass('up-loading')
        })

        it('does not mark an [up-expand] as active if the clicked link is not the first link', async function() {
          let [container, link1, link2, target] = htmlFixtureList(`
            <div up-expand>
              <a href="/path1" up-target="#target">link1</a>
              <a href="/path2" up-target="#target">link2</a>
             </div>
             <div id="target">target</div>
          `)
          up.hello(container)

          Trigger.clickSequence(link2)

          expect(link1).not.toHaveClass('up-active')
          expect(link2).toHaveClass('up-active')
          expect(container).not.toHaveClass('up-active')
          expect(target).toHaveClass('up-loading')
        })

        it('does not mark an [up-expand] as active if the first link is clicked, but is not the expanding link', async function() {
          let [container, link1, link2, target] = htmlFixtureList(`
            <div up-expand="link2">
              <a id="link1" href="/path1" up-target="#target">link1</a>
              <a id="link2" href="/path2" up-target="#target">link2</a>
             </div>
             <div id="target">target</div>
          `)
          up.hello(container)

          Trigger.clickSequence(link1)

          expect(link1).toHaveClass('up-active')
          expect(link2).not.toHaveClass('up-active')
          expect(container).not.toHaveClass('up-active')
          expect(target).toHaveClass('up-loading')
        })

      })

      it('is not keyboard-accessible, as screen readers will already announce the contained link', function() {
        const area = fixture('div[up-expand]')
        const link = e.affix(area, 'a[href="/path1"]')
        up.hello(area)

        expect(area).not.toBeKeyboardFocusable()
        expect(area.role).toBeBlank()
      })

      it('has a pointer cursor for visually abled mouse users', function() {
        const area = fixture('div[up-expand]')
        const link = e.affix(area, 'a[href="/path1"]')
        up.hello(area)

        expect(area).toHaveCursorStyle('pointer')
      })

      it('does not enlarge an area with [up-expand=false]', function() {
        const area = fixture('div[up-expand=false] a[href="/path"]')
        up.hello(area)

        expect(area).not.toBeFollowable()
      })

      it('copies up-related attributes of a contained link', function() {
        const $area = $fixture('div[up-expand] a[href="/path"][up-target="selector"][up-instant][up-preload]')
        up.hello($area)
        expect($area.attr('up-target')).toEqual('selector')
        expect($area.attr('up-instant')).toEqual('')
        expect($area.attr('up-preload')).toEqual('')
      })

//      it 'copies up-related classes of a contained link', ->
//        area = fixture('div[up-expand] a[href="/path"].up-current')
//        up.hello(area)
//        expect(area.attr('up-target')).toEqual('selector')

      it("renames a contained link's [href] attribute to [up-href] so the container is considered a link", function() {
        const $area = $fixture('div[up-expand] a[up-follow][href="/path"]')
        up.hello($area)
        expect($area.attr('up-href')).toEqual('/path')
      })

      it('copies attributes from the first link if there are multiple links', function() {
        const $area = $fixture('div[up-expand]')
        const $link1 = $area.affix('a[href="/path1"]')
        const $link2 = $area.affix('a[href="/path2"]')
        up.hello($area)
        expect($area.attr('up-href')).toEqual('/path1')
      })

      it("copies an contained non-link element with [up-href] attribute", function() {
        const $area = $fixture('div[up-expand] span[up-follow][up-href="/path"]')
        up.hello($area)
        expect($area.attr('up-href')).toEqual('/path')
      })

      it('can be used to enlarge the click area of a link', async function() {
        const [area] = htmlFixtureList(`
          <div up-expand>
            <a href="/path" up-follow>label</a>
          </div>
        `)
        up.hello(area)
        const renderSpy = up.render.mock().and.returnValue(Promise.resolve())
        Trigger.clickSequence(area)
        await wait()

        expect(renderSpy).toHaveBeenCalled()
      })

      it('does nothing when the user clicks another link in the expanded area', async function() {
        const $area = $fixture('div[up-expand]')
        const $expandedLink = $area.affix('a[href="/expanded-path"][up-follow]')
        const $otherLink = $area.affix('a[href="/other-path"][up-follow]')
        up.hello($area)
        const followSpy = up.link.follow.mock().and.returnValue(Promise.resolve())
        Trigger.clickSequence($otherLink)
        await wait()

        expect(followSpy.calls.count()).toEqual(1)
        expect(followSpy.calls.mostRecent().args[0]).toEqual($otherLink[0])
      })

      it('does nothing when the user clicks on an input in the expanded area', async function() {
        const $area = $fixture('div[up-expand]')
        const $expandedLink = $area.affix('a[href="/expanded-path"][up-follow]')
        const $input = $area.affix('input[name=email][type=text]')
        up.hello($area)
        const followSpy = up.link.follow.mock().and.returnValue(Promise.resolve())
        Trigger.clickSequence($input)
        await wait()

        expect(followSpy).not.toHaveBeenCalled()
      })

      it('does not trigger multiple replaces when the user clicks on the expanded area of an [up-instant] link (bugfix)', async function() {
        const $area = $fixture('div[up-expand] a[href="/path"][up-follow][up-instant]')
        up.hello($area)
        const renderSpy = up.render.mock().and.returnValue(Promise.resolve())
        Trigger.clickSequence($area)
        await wait()

        expect(renderSpy.calls.count()).toEqual(1)
      })

      describe('when Unpoly follows the expanded link', function() {

        it('follows the link itself, emitting up:link:follow on the link with the link as origin', async function() {
          const [area, link, cell] = htmlFixtureList(`
            <div up-expand>
              <a href="/path" up-follow>label</a>
              <span>text</span>
            </div>
          `)
          up.hello(area)
          const followListener = jasmine.createSpy('up:link:follow listener')
          up.on('up:link:follow', followListener)

          Trigger.clickSequence(cell)
          await wait()

          expect(followListener.calls.count()).toBe(1)
          const event = followListener.calls.argsFor(0)[0]
          expect(event.target).toBe(link)
          expect(event.renderOptions.origin).toBe(link)
          expect(jasmine.lastRequest().url).toMatchURL('/path')
        })

        it("resolves :origin in the link's target to the link", async function() {
          const [area] = htmlFixtureList(`
            <div id="area" up-expand>
              <a id="link" href="/path" up-target=":origin">label</a>
            </div>
          `)
          up.hello(area)

          Trigger.clickSequence(area)
          await wait()

          expect(jasmine.lastRequest().requestHeaders['X-Up-Target']).toBe('#link')
        })

        it('lets a listener for an attribute of the link handle a click on the area', async function() {
          // E.g. an app that shows its own confirmation dialog for links with a [data-confirm-dialog] attribute
          const [area] = htmlFixtureList(`
            <div up-expand>
              <a href="/path" up-follow data-confirm-dialog>label</a>
            </div>
          `)
          up.hello(area)
          const followListener = jasmine.createSpy('up:link:follow listener').and.callFake((event) => event.preventDefault())
          up.on('up:link:follow', '[data-confirm-dialog]', followListener)

          Trigger.clickSequence(area)
          await wait()

          expect(followListener).toHaveBeenCalled()
          expect(jasmine.Ajax.requests.count()).toBe(0)
        })

        it('returns focus to the link after an overlay opened from the area closes', async function() {
          const [area, link] = htmlFixtureList(`
            <div up-expand>
              <a href="#" up-layer="new" up-content="overlay content">label</a>
            </div>
          `)
          up.hello(area)

          Trigger.clickSequence(area)
          await wait()

          expect(up.layer.isOverlay()).toBe(true)

          up.layer.dismiss()
          await wait()

          expect(up.layer.isOverlay()).toBe(false)
          expect(link).toBeFocused()
        })

        it('preloads the link when the user hovers over the area, emitting up:link:preload on the link', async function() {
          up.link.config.preloadDelay = 0
          const [area, link] = htmlFixtureList(`
            <div up-expand>
              <a href="/path" up-follow up-preload>label</a>
            </div>
          `)
          up.hello(area)
          const preloadListener = jasmine.createSpy('up:link:preload listener')
          up.on('up:link:preload', preloadListener)

          Trigger.hoverSequence(area)
          await wait(50)

          expect(preloadListener.calls.count()).toBe(1)
          expect(preloadListener.calls.argsFor(0)[0].target).toBe(link)
          expect(jasmine.lastRequest().url).toMatchURL('/path')
        })

        it('does not preload an unsafe link when the user hovers over the area', async function() {
          up.link.config.preloadDelay = 0
          const [area] = htmlFixtureList(`
            <div up-expand>
              <a href="/path" up-follow up-preload data-method="delete">label</a>
            </div>
          `)
          up.hello(area)

          Trigger.hoverSequence(area)
          await wait(50)

          expect(jasmine.Ajax.requests.count()).toBe(0)
        })

        it('follows the area itself when its link is no longer in the area', async function() {
          const [area, link] = htmlFixtureList(`
            <div up-expand>
              <a href="/path" up-follow>label</a>
            </div>
          `)
          up.hello(area)
          link.remove()
          const followListener = jasmine.createSpy('up:link:follow listener')
          up.on('up:link:follow', followListener)

          Trigger.clickSequence(area)
          await wait()

          expect(followListener.calls.argsFor(0)[0].target).toBe(area)
          expect(jasmine.lastRequest().url).toMatchURL('/path')
        })

      })

      describe('when the expanded link has Rails attributes [data-method] and [data-confirm]', function() {

        let html = `
          <table>
            <tr up-expand>
              <td><a href="/posts/1" up-follow data-method="delete" data-confirm="Really delete?">Delete</a></td>
              <td id="cell">Post 1</td>
            </tr>
          </table>
        `

        async function clickCellAndExpectConfirmedDelete() {
          spyOn(window, 'confirm').and.returnValue(true)

          Trigger.clickSequence('#cell')
          await wait()

          expect(window.confirm).toHaveBeenCalledWith('Really delete?')
          // Unpoly wraps a DELETE request in a POST request with a { _method } param.
          expect(jasmine.lastRequest().url).toMatchURL('/posts/1')
          expect(jasmine.lastRequest().data()['_method']).toEqual(['DELETE'])
        }

        function expectRowWithoutMethodOrConfirm(row) {
          expect(row).not.toHaveAttribute('data-method')
          expect(row).not.toHaveAttribute('data-confirm')
          expect(row).not.toHaveAttribute('up-method')
          expect(row).not.toHaveAttribute('up-confirm')
        }

        it("confirms and sends a DELETE request through the link's attributes when the user clicks the area", async function() {
          const [table] = htmlFixtureList(html)
          const row = table.querySelector('tr')
          up.hello(table)

          expectRowWithoutMethodOrConfirm(row)
          await clickCellAndExpectConfirmedDelete()
        })

        describe('when Rails UJS is loaded', function() {

          beforeEach(function() {
            this.oldRails = $.rails
            $.rails = {}
          })

          afterEach(function() {
            $.rails = this.oldRails
          })

          it("converts the link's attributes, and confirms and sends a DELETE request when the user clicks the area", async function() {
            const [table] = htmlFixtureList(html)
            const row = table.querySelector('tr')
            const link = table.querySelector('a')
            up.hello(table)

            expect(link).toHaveAttribute('up-method', 'delete')
            expect(link).toHaveAttribute('up-confirm', 'Really delete?')
            expectRowWithoutMethodOrConfirm(row)

            await clickCellAndExpectConfirmedDelete()
          })

        })

      })

      describe('when Unpoly would not follow the expanded link', function() {

        const linkCases = {
          'a[download]': '<a href="/file.pdf" download>label</a>',
          'a[target=_blank]': '<a href="/path" target="_blank">label</a>',
          'a[up-follow=false]': '<a href="/path" up-follow="false" up-target="#target">label</a>',
          'a cross-origin link': '<a href="https://other-domain.tld/path">label</a>',
          'a plain link': '<a href="/path">label</a>',
        }

        for (let [description, linkHTML] of Object.entries(linkCases)) {
          describe(`for ${description}`, function() {

            it('does not make the area followable', function() {
              const [area, link] = htmlFixtureList(`<div up-expand>${linkHTML}</div>`)
              up.hello(area)

              expect(area).not.toBeFollowable()
              expect(area).not.toHaveAttribute('up-follow')
            })

            it("gives the area the link's URL, so [up-nav] can mark it as .up-current", function() {
              const [area, link] = htmlFixtureList(`<div up-expand>${linkHTML}</div>`)
              up.hello(area)

              expect(area).toHaveAttribute('up-href', link.getAttribute('href'))
            })

            it('clicks the link when the area is clicked, so the browser does what the link does', async function() {
              const [area, link] = htmlFixtureList(`<div up-expand>${linkHTML}</div>`)
              up.hello(area)
              spyOn(link, 'click').and.callThrough()
              const followListener = jasmine.createSpy('up:link:follow listener')
              up.on('up:link:follow', followListener)

              Trigger.clickSequence(area)

              // The link is clicked synchronously within the user's click, so popup blockers allow it.
              expect(link.click).toHaveBeenCalledTimes(1)
              expect(link).toHaveBeenDefaultFollowed()

              await wait()

              expect(followListener).not.toHaveBeenCalled()
              expect(jasmine.Ajax.requests.count()).toBe(0)
            })

          })
        }

        it('does not click the link again when the link itself is clicked', async function() {
          const [area, link] = htmlFixtureList(`
            <div up-expand>
              <a href="/file.pdf" download>label</a>
            </div>
          `)
          up.hello(area)
          spyOn(link, 'click').and.callThrough()

          Trigger.clickSequence(link)
          await wait()

          expect(link.click).not.toHaveBeenCalled()
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('does not click the link when the user clicks a field in the area', async function() {
          const [area, link, input] = htmlFixtureList(`
            <div up-expand>
              <a href="/file.pdf" download>label</a>
              <input type="text" name="email">
            </div>
          `)
          up.hello(area)
          spyOn(link, 'click')

          Trigger.clickSequence(input)
          await wait()

          expect(link.click).not.toHaveBeenCalled()
        })

        it('does not click the link when the user clicks another link in the area', async function() {
          const [area, link, otherLink] = htmlFixtureList(`
            <div up-expand>
              <a href="/file.pdf" download>label</a>
              <a href="/other-path" up-follow>other label</a>
            </div>
          `)
          up.hello(area)
          spyOn(link, 'click')
          const followSpy = up.link.follow.mock().and.returnValue(Promise.resolve())

          Trigger.clickSequence(otherLink)
          await wait()

          expect(link.click).not.toHaveBeenCalled()
          expect(followSpy.calls.count()).toBe(1)
          expect(followSpy.calls.argsFor(0)[0]).toBe(otherLink)
        })

        it('does not click the link when the user holds a modifier key while clicking the area', async function() {
          const [area, link] = htmlFixtureList(`
            <div up-expand>
              <a href="/file.pdf" download>label</a>
            </div>
          `)
          up.hello(area)
          spyOn(link, 'click')

          Trigger.clickSequence(area, { ctrlKey: true })
          await wait()

          expect(link.click).not.toHaveBeenCalled()
        })

        it('does not preload when the user hovers over the area', async function() {
          up.link.config.preloadDelay = 0
          const [area, link] = htmlFixtureList(`
            <div up-expand>
              <a href="/file.pdf" download up-preload>label</a>
            </div>
          `)
          up.hello(area)

          Trigger.hoverSequence(area)
          await wait(50)

          expect(area).not.toHaveAttribute('up-preload')
          expect(jasmine.Ajax.requests.count()).toBe(0)
        })

      })

      describe('when Unpoly handles the expanded link without following it', function() {

        it('emits the [up-emit] event once when the user clicks the area outside the link', async function() {
          const [area, link, cell] = htmlFixtureList(`
            <div up-expand>
              <a href="#" up-emit="provider:selected">Provider</a>
              <span>Address</span>
            </div>
          `)
          up.hello(area)
          const listener = jasmine.createSpy('provider:selected listener')
          up.on('provider:selected', listener)

          Trigger.clickSequence(cell)
          await wait()

          expect(listener.calls.count()).toBe(1)
        })

        it('emits the [up-emit] event once when the area is within a popup overlay', async function() {
          const [anchor] = htmlFixtureList('<span>anchor</span>')
          await up.layer.open({ mode: 'popup', origin: anchor, fragment: `
            <div id="popup-content" up-expand>
              <a href="#" up-emit="provider:selected">Provider</a>
              <span id="cell">Address</span>
            </div>
          ` })
          const listener = jasmine.createSpy('provider:selected listener')
          up.on('provider:selected', listener)

          Trigger.clickSequence('#cell')
          await wait()

          expect(listener.calls.count()).toBe(1)
        })

        it('emits up:click once on an [up-clickable] element', async function() {
          const [area, button, cell] = htmlFixtureList(`
            <div up-expand="[up-clickable]">
              <span up-clickable>Choose</span>
              <span>Text</span>
            </div>
          `)
          up.hello(area)
          const listener = jasmine.createSpy('up:click listener')
          button.addEventListener('up:click', listener)

          Trigger.clickSequence(cell)
          await wait()

          expect(listener.calls.count()).toBe(1)
        })

        it('lets a delegated up:click listener handle an expanded [up-clickable] element when the user clicks the area outside the element', async function() {
          const [area, button, cell] = htmlFixtureList(`
            <div up-expand="[up-clickable]">
              <span up-clickable>Choose</span>
              <span>Text</span>
            </div>
          `)
          up.hello(area)
          spyOn(button, 'click').and.callThrough()
          const elementListener = jasmine.createSpy('up:click listener on element')
          button.addEventListener('up:click', elementListener)
          const delegatedListener = jasmine.createSpy('delegated up:click listener')
          up.on('up:click', '[up-clickable]', delegatedListener)

          Trigger.clickSequence(cell)
          await wait()

          expect(button.click).toHaveBeenCalledTimes(1)
          expect(elementListener.calls.count()).toBe(1)
          expect(delegatedListener.calls.count()).toBe(1)
        })

        it('lets a delegated up:click listener handle an expanded [up-clickable] element when the user clicks the element', async function() {
          const [area, button] = htmlFixtureList(`
            <div up-expand="[up-clickable]">
              <span up-clickable>Choose</span>
              <span>Text</span>
            </div>
          `)
          up.hello(area)
          spyOn(button, 'click').and.callThrough()
          const elementListener = jasmine.createSpy('up:click listener on element')
          button.addEventListener('up:click', elementListener)
          const delegatedListener = jasmine.createSpy('delegated up:click listener')
          up.on('up:click', '[up-clickable]', delegatedListener)

          Trigger.clickSequence(button)
          await wait()

          expect(button.click).not.toHaveBeenCalled()
          expect(elementListener.calls.count()).toBe(1)
          expect(delegatedListener.calls.count()).toBe(1)
        })

        it('emits the [up-emit] event of an expanded non-link element once when the user clicks the area outside the element', async function() {
          const [area, element, cell] = htmlFixtureList(`
            <div up-expand="[up-emit]">
              <span up-emit="provider:selected">Provider</span>
              <span>Address</span>
            </div>
          `)
          up.hello(area)
          const listener = jasmine.createSpy('provider:selected listener')
          up.on('provider:selected', listener)

          Trigger.clickSequence(cell)
          await wait()

          expect(listener.calls.count()).toBe(1)
        })

        it('emits the [up-emit] event of an expanded non-link element once when the user clicks the element', async function() {
          const [area, element] = htmlFixtureList(`
            <div up-expand="[up-emit]">
              <span up-emit="provider:selected">Provider</span>
              <span>Address</span>
            </div>
          `)
          up.hello(area)
          const listener = jasmine.createSpy('provider:selected listener')
          up.on('provider:selected', listener)

          Trigger.clickSequence(element)
          await wait()

          expect(listener.calls.count()).toBe(1)
        })

        it('accepts the overlay when the link has [up-accept]', async function() {
          const acceptedListener = jasmine.createSpy('onAccepted listener')
          await up.layer.open({ mode: 'modal', onAccepted: acceptedListener, fragment: `
            <div id="modal-content" up-expand>
              <a href="#" up-accept='{ "id": 5 }'>Choose</a>
              <span id="cell">Text</span>
            </div>
          ` })

          Trigger.clickSequence('#cell')
          await wait()

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptedListener.calls.count()).toBe(1)
          expect(acceptedListener.calls.argsFor(0)[0].value).toEqual({ id: 5 })
        })

        it('dismisses the overlay when the link has [up-dismiss]', async function() {
          const dismissedListener = jasmine.createSpy('onDismissed listener')
          await up.layer.open({ mode: 'modal', onDismissed: dismissedListener, fragment: `
            <div id="modal-content" up-expand>
              <a href="#" up-dismiss>Cancel</a>
              <span id="cell">Text</span>
            </div>
          ` })

          Trigger.clickSequence('#cell')
          await wait()

          expect(up.layer.isRoot()).toBe(true)
          expect(dismissedListener.calls.count()).toBe(1)
        })

        it('dismisses a popup overlay when the link has [up-dismiss]', async function() {
          const [anchor] = htmlFixtureList('<span>anchor</span>')
          const dismissedListener = jasmine.createSpy('onDismissed listener')
          await up.layer.open({ mode: 'popup', origin: anchor, onDismissed: dismissedListener, fragment: `
            <div id="popup-content" up-expand>
              <a href="#" up-dismiss>Cancel</a>
              <span id="cell">Text</span>
            </div>
          ` })

          Trigger.clickSequence('#cell')
          await wait()

          expect(up.layer.isRoot()).toBe(true)
          expect(dismissedListener.calls.count()).toBe(1)
        })

      })

      describe('when nested in another [up-expand] area', function() {

        let html = (innerCell) => `
          <table>
            <tbody>
              <tr up-expand>
                <td><a href="/edit" up-follow up-layer="new">Edit</a></td>
                <td>Name</td>
                ${innerCell}
              </tr>
            </tbody>
          </table>
        `

        it('follows the inner link once when the user clicks the inner area, and the outer link when the user clicks elsewhere', async function() {
          const [table, tbody, row, editCell, editLink, nameCell, qrCell, qrLink] = htmlFixtureList(html(`
            <td up-expand><a href="/qr" up-follow up-layer="new">QR</a></td>
          `))
          up.hello(row)
          const followListener = jasmine.createSpy('up:link:follow listener').and.callFake((event) => event.preventDefault())
          up.on('up:link:follow', followListener)

          Trigger.clickSequence(qrCell)
          await wait()

          expect(followListener.calls.count()).toBe(1)
          expect(followListener.calls.argsFor(0)[0].target).toBe(qrLink)

          Trigger.clickSequence(nameCell)
          await wait()

          expect(followListener.calls.count()).toBe(2)
          expect(followListener.calls.argsFor(1)[0].target).toBe(editLink)
        })

        const nonFollowedCases = {
          'a[download]': '<a href="/file.pdf" download>Download</a>',
          'a[up-follow=false]': '<a href="/path" up-follow="false">Download</a>',
        }

        for (let [description, linkHTML] of Object.entries(nonFollowedCases)) {
          it(`clicks the inner link when the user clicks the inner area around ${description}, and does not follow the outer link`, async function() {
            const [table, tbody, row, editCell, editLink, nameCell, innerCell, innerLink] = htmlFixtureList(html(`
              <td up-expand>${linkHTML}</td>
            `))
            up.hello(row)
            spyOn(innerLink, 'click').and.callThrough()
            const followListener = jasmine.createSpy('up:link:follow listener')
            up.on('up:link:follow', followListener)

            Trigger.clickSequence(innerCell)
            await wait()

            expect(innerLink.click).toHaveBeenCalledTimes(1)
            expect(innerLink).toHaveBeenDefaultFollowed()
            expect(followListener).not.toHaveBeenCalled()
            expect(jasmine.Ajax.requests.count()).toBe(0)
          })
        }

        const outerCases = {
          'an [up-expand] element without a link': '<td up-expand>No link</td>',
          'an [up-expand=false] element': '<td up-expand="false"><a href="/file.pdf" download>Download</a></td>',
        }

        for (let [description, cellHTML] of Object.entries(outerCases)) {
          it(`follows the outer link when the user clicks ${description}`, async function() {
            const [table, tbody, row, editCell, editLink, nameCell, innerCell] = htmlFixtureList(html(cellHTML))
            up.hello(row)
            const followListener = jasmine.createSpy('up:link:follow listener').and.callFake((event) => event.preventDefault())
            up.on('up:link:follow', followListener)

            Trigger.clickSequence(innerCell)
            await wait()

            expect(followListener.calls.count()).toBe(1)
            expect(followListener.calls.argsFor(0)[0].target).toBe(editLink)
          })
        }

      })

      if (up.migrate.loaded) {
        it('makes the expanded area followable if the expanded link is [up-dash] with a selector (bugfix)', function() {
          const $area = $fixture('div[up-expand] a[href="/path"][up-dash=".element"]')
          up.hello($area)
          expect($area).toBeFollowable()
          expect($area.attr('up-target')).toEqual('.element')
        })

        it('makes the expanded area followable if the expanded link is [up-dash] without a selector (bugfix)', function() {
          const $area = $fixture('div[up-expand] a[href="/path"][up-dash]')
          up.hello($area)
          expect($area).toBeFollowable()
        })
      }

      describe('with a CSS selector in the property value', function() {

        it("expands the contained link that matches the selector", function() {
          const $area = $fixture('div[up-expand=".second"]')
          const $link1 = $area.affix('a.first[href="/path1"]')
          const $link2 = $area.affix('a.second[href="/path2"]')
          up.hello($area)
          expect($area.attr('up-href')).toEqual('/path2')
        })

        it('does nothing if no contained link matches the selector', function() {
          const $area = $fixture('div[up-expand=".foo"]')
          const $link = $area.affix('a[href="/path1"]')
          up.hello($area)
          expect($area.attr('up-href')).toBeUndefined()
        })

        it('does not match an element that is not a descendant', function() {
          const $area = $fixture('div[up-expand=".second"]')
          const $link1 = $area.affix('a.first[href="/path1"]')
          const $link2 = $fixture('a.second[href="/path2"]') // not a child of $area
          up.hello($area)
          expect($area.attr('up-href')).toBeUndefined()
        })

        describe('feedback classes', function() {

          it('marks both [up-expand] container and matched link as .up-active when the container is clicked', async function() {
            let [container, link1, link2, target] = htmlFixtureList(`
              <div up-expand="#link2">
                <a id="link1" href="/path1" up-target="#target">link1</a>
                <a id="link2" href="/path2" up-target="#target">link2</a>
               </div>
               <div id="target">target</div>
            `)
            up.hello(container)

            Trigger.clickSequence(container)

            expect(link1).not.toHaveClass('up-active')
            expect(link2).toHaveClass('up-active')
            expect(container).toHaveClass('up-active')
            expect(target).toHaveClass('up-loading')
          })

          it('marks both [up-expand] container and matched link as .up-active when the link is clicked', async function() {
            let [container, link1, link2, target] = htmlFixtureList(`
              <div up-expand="#link2">
                <a id="link1" href="/path1" up-target="#target">link1</a>
                <a id="link2" href="/path2" up-target="#target">link2</a>
               </div>
               <div id="target">target</div>
            `)
            up.hello(container)

            Trigger.clickSequence(link2)

            expect(link1).not.toHaveClass('up-active')
            expect(link2).toHaveClass('up-active')
            expect(container).toHaveClass('up-active')
            expect(target).toHaveClass('up-loading')
          })

        })
      })
    })

    require('./link_nested_click_spec')

    require('./link_preload_attr_spec')

    require('./link_defer_spec')

    describe('up:click', function() {

      describe('on a link that is not [up-instant]', function() {

        it('emits an up:click event on click', function() {
          const link = fixture('a[href="/path"]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          Trigger.click(link)
          expect(listener).toHaveBeenCalled()
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('exposes the underlying click event as event.originalEvent', function() {
          const [link] = htmlFixtureList('<a href="/path">label</a>')
          let clickEvent = null
          link.addEventListener('click', (event) => clickEvent = event)
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)

          Trigger.click(link)

          expect(listener).toHaveBeenCalled()
          expect(clickEvent).toBeEvent('click')
          expect(listener.calls.argsFor(0)[0].originalEvent).toBe(clickEvent)
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('does not crash with a synthetic click event that may not have all properties defined (bugfix)', function() {
          const link = fixture('a[href="/path"]', { text: 'label' })
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          const event = new Event('click', { bubbles: true, cancelable: true })
          link.dispatchEvent(event)

          expect(listener).toHaveBeenCalled()
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('prevents the click event when the up:click event is prevented', function() {
          let clickEvent = null
          const link = fixture('a[href="/path"]')
          link.addEventListener('click', (event) => clickEvent = event)
          link.addEventListener('up:click', (event) => event.preventDefault())
          Trigger.click(link)
          expect(clickEvent.defaultPrevented).toBe(true)
        })

        it('does not emit an up:click event if an element has covered the click coordinates on mousedown, which would cause browsers to create a click event on body', async function() {
          const link = fixture('a[href="/path"]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          link.addEventListener('mousedown', () => up.layer.open({ mode: 'cover', content: 'cover text' }))
          Trigger.mousedown(link)

          await wait()

          expect(up.layer.mode).toBe('cover')
          Trigger.click(link)

          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('emits an up:click event when an element within a popup overlay is clicked with the keyboard', async function() {
          const anchor = fixture('span', { text: 'label' })
          const layer = await up.layer.open({ mode: 'popup', text: 'initial text', origin: anchor })
          const link = layer.affix('a[href="/path"]', { text: 'label' })
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)

          Trigger.clickLinkWithKeyboard(link)

          await wait()

          expect(link).toHaveBeenDefaultFollowed()
          expect(listener).toHaveBeenCalled()
        })

        it('does not emit an up:click event if the right mouse button is used', async function() {
          const link = fixture('a[href="/path"]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          Trigger.click(link, { button: 2 })

          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('does not emit an up:click event if shift is pressed during the click', async function() {
          const link = fixture('a[href="/path"]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          Trigger.click(link, { shiftKey: true })

          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('does not emit an up:click event if ctrl is pressed during the click', async function() {
          const link = fixture('a[href="/path"]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          Trigger.click(link, { ctrlKey: true })

          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('does not emit an up:click event if meta is pressed during the click', async function() {
          const link = fixture('a[href="/path"]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          Trigger.click(link, { metaKey: true })

          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(link).toHaveBeenDefaultFollowed()
        })

        it('emits a prevented up:click event if the click was already prevented', function() {
          const link = fixture('a[href="/path"]')
          link.addEventListener('click', (event) => event.preventDefault())
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          Trigger.click(link)
          expect(listener).toHaveBeenCalled()
          expect(listener.calls.argsFor(0)[0].defaultPrevented).toBe(true)
        })

        describe('when the click is made by JavaScript', function() {

          it('emits an up:click event and follows the link within a popup overlay', async function() {
            const [anchor] = htmlFixtureList('<span>anchor</span>')
            await up.layer.open({ mode: 'popup', origin: anchor, fragment: `
              <div id="popup-content">
                <a href="/path" up-follow>label</a>
              </div>
            ` })
            const link = up.fragment.get('#popup-content a')
            const listener = jasmine.createSpy('up:click listener')
            link.addEventListener('up:click', listener)

            link.click()
            await wait()

            expect(listener.calls.count()).toBe(1)
            expect(jasmine.lastRequest().url).toMatchURL('/path')
          })

          it("emits an up:click event when the link is clicked by another element's click handler", async function() {
            const [button, link] = htmlFixtureList(`
              <span id="button">button</span>
              <a href="/path" up-follow>label</a>
            `)
            button.addEventListener('click', () => link.click())
            const listener = jasmine.createSpy('up:click listener')
            link.addEventListener('up:click', listener)

            Trigger.clickSequence(button)
            await wait()

            expect(listener.calls.count()).toBe(1)
            expect(jasmine.lastRequest().url).toMatchURL('/path')
          })

        })
      })

      describe('on a link that is [up-instant]', function() {

        it('emits an up:click event on mousedown', function() {
          const link = fixture('a[href="/path"][up-instant]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          Trigger.mousedown(link)
          expect(listener).toHaveBeenCalled()
        })

        it('does not emit an up:click event on click if there was an earlier mousedown event that was default-prevented', function() {
          const link = fixture('a[href="/path"][up-instant]')
          const listener = jasmine.createSpy('up:click listener')
          Trigger.mousedown(link)
          link.addEventListener('up:click', listener)
          Trigger.click(link)
          expect(listener).not.toHaveBeenCalled()
        })

        it('prevents a click event if there was an earlier mousedown event that was converted to an up:click', function() {
          const link = fixture('a[href="/path"][up-instant]')
          const clickListener = jasmine.createSpy('click listener')
          link.addEventListener('click', clickListener)
          Trigger.mousedown(link)
          Trigger.click(link)
          expect(clickListener.calls.argsFor(0)[0].defaultPrevented).toBe(true)
        })

        it('does not emit multiple up:click events in a single click sequence', function() {
          const link = fixture('a[href="/path"][up-instant]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)

          Trigger.clickSequence(link)
          expect(listener.calls.count()).toBe(1)
        })

        it('emits multiple up:click events on multiple click sequences on the same link', function() {
          const link = fixture('a[href="/path"][up-instant]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)

          Trigger.clickSequence(link)
          expect(listener.calls.count()).toBe(1)

          Trigger.clickSequence(link)
          expect(listener.calls.count()).toBe(2)
        })

        it('does emit an up:click event on click if there was an earlier mousedown event that was not default-prevented (happens when the user CTRL+clicks and Unpoly won\'t follow)', function() {
          const link = fixture('a[href="/path"][up-instant]')
          const listener = jasmine.createSpy('up:click listener')
          link.addEventListener('up:click', listener)
          Trigger.mousedown(link)
          Trigger.click(link)
          expect(listener).toHaveBeenCalled()
        })

        it('does emit an up:click event if there was a click without mousedown (happens when a link is activated with the Enter key)', function() {
          const link = fixture('a[href="/path"][up-instant]')
          const listener = jasmine.createSpy('up:click listener').and.callFake((event) => event.preventDefault())
          link.addEventListener('up:click', listener)
          Trigger.click(link)
          expect(listener).toHaveBeenCalled()
        })

        it('prevents the mousedown event when the up:click event is prevented', function() {
          let mousedownEvent = null
          const link = fixture('a[href="/path"][up-instant]')
          link.addEventListener('mousedown', (event) => mousedownEvent = event)
          link.addEventListener('up:click', (event) => event.preventDefault())
          Trigger.mousedown(link)
          expect(mousedownEvent.defaultPrevented).toBe(true)
        })

        describe('on a touch device', function() {

          it('emits up:click on click (not mousedown) as the user may be long-pressing to open the context menu', async function() {
            const link = fixture('a[href="/path"][up-instant]')
            const listener = jasmine.createSpy('up:click listener').and.callFake((event) => event.preventDefault())
            link.addEventListener('up:click', listener)

            Trigger.pointerdown(link)
            Trigger.touchstart(link)

            await wait(100)

            expect(listener.calls.count()).toBe(0)

            Trigger.mousedown(link)
            await wait()
            expect(listener.calls.count()).toBe(0)

            Trigger.click(link)
            await wait()
            expect(listener.calls.count()).toBe(1)
          })

        })

      })

      describe('on a non-interactive element that is not [up-instant]', function() {

        it('emits an up:click event on click', function() {
          const div = fixture('div')
          const listener = jasmine.createSpy('up:click listener')
          div.addEventListener('up:click', listener)
          Trigger.click(div)
          expect(listener).toHaveBeenCalled()
        })

        it('does not emit an up:click event on ANY element if the user has dragged away between mousedown and mouseup', function() {
          const div = fixture('div')
          const other = fixture('div')
          const listener = jasmine.createSpy('up:click listener')
          up.on('up:click', listener)
          Trigger.mousedown(other)
          Trigger.mouseup(div)
          Trigger.click(document.body)
          expect(listener).not.toHaveBeenCalled()
        })

        it('prevents the click event when the up:click event is prevented', function() {
          let clickEvent = null
          const div = fixture('div')
          div.addEventListener('click', (event) => clickEvent = event)
          div.addEventListener('up:click', (event) => event.preventDefault())
          Trigger.click(div)
          expect(clickEvent.defaultPrevented).toBe(true)
        })
      })

      describe('on a non-interactive element that is [up-instant]', function() {

        it('emits an up:click event on mousedown', function() {
          const div = fixture('div[up-instant]')
          const listener = jasmine.createSpy('up:click listener')
          div.addEventListener('up:click', listener)
          Trigger.mousedown(div)
          expect(listener).toHaveBeenCalled()
        })

        describe('on a touch device', function() {

          it("emits up:click on mousedown (not click) as the user can't long-press to open a context menu", async function() {
            const link = fixture('div[up-instant]')
            const listener = jasmine.createSpy('up:click listener')
            link.addEventListener('up:click', listener)

            Trigger.pointerdown(link)
            Trigger.touchstart(link)

            await wait(100)

            expect(listener.calls.count()).toBe(0)

            Trigger.mousedown(link)
            await wait()
            expect(listener.calls.count()).toBe(1)

            Trigger.click(link)
            await wait()
            expect(listener.calls.count()).toBe(1)
          })

        })

      })

      describe('on a button[type=submit]', function() {

        it('emits an up:click event on click', function() {
          const [form, button] = htmlFixtureList(`
            <form>
              <button type="submit">label</button>
            </form>
          `)
          form.addEventListener('submit', (event) => event.preventDefault())
          const buttonListener = jasmine.createSpy('up:click listener')
          button.addEventListener('up:click', buttonListener)

          Trigger.clickSequence(button)

          expect(buttonListener.calls.count()).toBe(1)
        })

        it('does not emit up:click if the button is [disabled]', function() {
          const [form, button] = htmlFixtureList(`
            <form>
              <button type="submit" disabled>label</button>
            </form>
          `)
          form.addEventListener('submit', (event) => event.preventDefault())
          const listener = jasmine.createSpy('up:click listener')
          button.addEventListener('up:click', listener)

          Trigger.clickSequence(button)

          expect(listener.calls.count()).toBe(0)
        })
      })

      describe('on a button[type=button]', function() {

        it('emits an up:click event on click', function() {
          const [form, button] = htmlFixtureList(`
            <form>
              <button type="button">label</button>
            </form>
          `)
          const buttonListener = jasmine.createSpy('up:click listener')
          button.addEventListener('up:click', buttonListener)

          Trigger.clickSequence(button)

          expect(buttonListener.calls.count()).toBe(1)
        })

        it('does not emit up:click if the button is [disabled]', function() {
          const [form, button] = htmlFixtureList(`
            <form>
              <button type="button" disabled>label</button>
            </form>
          `)
          const listener = jasmine.createSpy('up:click listener')
          button.addEventListener('up:click', listener)

          Trigger.clickSequence(button)

          expect(listener.calls.count()).toBe(0)
        })
      })

      describe('on a input[type=submit]', function() {

        it('emits an up:click event on click', function() {
          const [form, button] = htmlFixtureList(`
            <form>
              <input type="submit">label</input>
            </form>
          `)
          form.addEventListener('submit', (event) => event.preventDefault())
          const buttonListener = jasmine.createSpy('up:click listener')
          button.addEventListener('up:click', buttonListener)

          Trigger.clickSequence(button)

          expect(buttonListener.calls.count()).toBe(1)
        })

        it('does not emit up:click if the button is [disabled]', function() {
          const [form, button] = htmlFixtureList(`
            <form>
              <input type="submit" disabled>label</input>
            </form>
          `)
          form.addEventListener('submit', (event) => event.preventDefault())
          const listener = jasmine.createSpy('up:click listener')
          button.addEventListener('up:click', listener)

          Trigger.clickSequence(button)

          expect(listener.calls.count()).toBe(0)
        })
      })
    })

    describe('[up-clickable]', function() {

      it('makes the element emit up:click events on click', async function() {
        const fauxButton = helloFixture('.hyperlink[up-clickable]')
        const clickListener = jasmine.createSpy('up:click listener')
        fauxButton.addEventListener('up:click', clickListener)

        Trigger.clickSequence(fauxButton)

        expect(clickListener.calls.count()).toBe(1)
      })

      it('does not override an existing [tabindex] attribute', function() {
        const [fauxButton] = htmlFixtureList('<span up-clickable tabindex="-1">label</span>')
        up.hello(fauxButton)

        expect(fauxButton).toHaveAttribute('tabindex', '-1')
      })

      it('makes the element emit up:click events on Enter', async function() {
        const fauxButton = helloFixture('.hyperlink[up-clickable]')
        const clickListener = jasmine.createSpy('up:click listener')
        fauxButton.addEventListener('up:click', clickListener)

        Trigger.keySequence(fauxButton, 'Enter')

        expect(clickListener).toHaveBeenCalled()
      })

      it('makes the element focusable for keyboard users', function() {
        const fauxButton = helloFixture('.hyperlink[up-clickable]')

        expect(fauxButton).toBeKeyboardFocusable()
      })

      it('does not make an element clickable that matches up.link.config.noClickableSelectors', function() {
        up.link.config.noClickableSelectors.push('.not-clickable')
        const [fauxButton] = htmlFixtureList('<span class="not-clickable" up-clickable>label</span>')
        up.hello(fauxButton)

        expect(fauxButton).not.toHaveAttribute('tabindex')
        expect(fauxButton).not.toHaveAttribute('role')
        expect(fauxButton).not.toBeKeyboardFocusable()
      })

      it('gives the element a pointer cursor if it has [up-follow] and hence looks like a link', function() {
        const fauxButton = helloFixture('.hyperlink[up-clickable][up-follow]')

        expect(getComputedStyle(fauxButton).cursor).toEqual('pointer')
      })

      it('gives the element a pointer cursor if it has [role=link] and hence looks like a link', function() {
        const fauxButton = helloFixture('.hyperlink[up-clickable][role=link]')

        expect(getComputedStyle(fauxButton).cursor).toEqual('pointer')
      })

      it('gives the element a default cursor if it does not look like a link', function() {
        const fauxButton = helloFixture('.hyperlink[up-clickable]')

        expect(getComputedStyle(fauxButton).cursor).toEqual('auto')
      })

      it('makes other selectors clickable via up.link.config.clickableSelectors', function() {
        up.link.config.clickableSelectors.push('.foo')
        const fauxButton = helloFixture('.foo')

        expect(fauxButton).toBeKeyboardFocusable()
        expect(fauxButton).toHaveAttribute('up-clickable')
        expect(fauxButton.role).toBe('button')
      })

      it('does not set clickable-related attributes on a form with an [up-target] attribute (bugfix)', function() {
        const form = fixture('form[method=post][action="/action"][up-target="#target"]')
        up.hello(form)
        expect(form).not.toHaveAttribute('role')
        expect(form).not.toHaveAttribute('up-clickable')
      })

      describe('when applied on a link (which is already interactive)', function() {

        it('does not set a [role] attribute', function() {
          const link = helloFixture('a[href="/path"][up-clickable]', { text: 'label' })
          expect(link).not.toHaveAttribute('role')
        })

        it('does not cause duplicate up:click events when activated with the keyboard', async function() {
          const link = helloFixture('a[href="/path"][up-clickable]', { text: 'label' })
          const listener = jasmine.createSpy('up:click listener').and.callFake((event) => event.preventDefault())
          link.addEventListener('up:click', listener)

          Trigger.clickLinkWithKeyboard(link)

          expect(listener.calls.count()).toBe(1)
        })
      })

      describe('[role] attribute', function() {

        it('sets [role=button] on a non-interactive element', function() {
          const fauxButton = helloFixture('.hyperlink[up-clickable]')
          expect(fauxButton).toHaveAttribute('role', 'button')
        })

        it('does not override an existing [role] attribute', function() {
          const fauxButton = helloFixture('.hyperlink[up-clickable][role="existing-role"]')
          expect(fauxButton).toHaveAttribute('role', 'existing-role')
        })

        it('sets [role=link] for an a:not([href]) element, like a[up-content]', function() {
          const fauxLink = helloFixture('a[up-content="inner"][up-target="#target"]')
          expect(fauxLink).toHaveAttribute('role', 'link')
        })

        it('sets [role=link] for an [up-follow][up-href] element', function() {
          const fauxLink = helloFixture('a[up-follow][up-href="/path"]')
          expect(fauxLink).toHaveAttribute('role', 'link')
        })
      })

      describe('with [up-instant]', function() {
        it('emits up:click on mousedown instead of click', async function() {
          const fauxButton = helloFixture('.hyperlink[up-clickable][up-instant]')
          const clickListener = jasmine.createSpy('up:click listener')
          fauxButton.addEventListener('up:click', clickListener)

          Trigger.mousedown(fauxButton)
          expect(clickListener.calls.count()).toBe(1)

          // No additional up:click is emitted
          Trigger.click(fauxButton)
          expect(clickListener.calls.count()).toBe(1)
        })
      })

      describe('on an element that is already interactive', function() {

        it('does not set attributes on an a[href] element', function() {
          const realLink = helloFixture('a[href="/path"][up-clickable]')
          expect(realLink).not.toHaveAttribute('role')
          expect(realLink).not.toHaveAttribute('tabindex')
        })

        it('does not set attributes on a button element', function() {
          const realButton = helloFixture('button[up-clickable]')
          expect(realButton).not.toHaveAttribute('role')
          expect(realButton).not.toHaveAttribute('tabindex')
        })

        it('does not cause duplicate up:click events when activated with the keyboard', async function() {
          const link = helloFixture('a[href="/path"][up-clickable]', { text: 'label' })
          const listener = jasmine.createSpy('up:click listener').and.callFake((event) => event.preventDefault())
          link.addEventListener('up:click', listener)

          Trigger.clickLinkWithKeyboard(link)

          expect(listener.calls.count()).toBe(1)
        })
      })
    })

    describe('a[up-disable]', function() {

      describe('without an attribute value', function() {
        it('disables fields of an enclosing form', async function() {
          fixture('#target', { text: 'old text' })
          const form = fixture('form#form')
          const input = e.affix(form, 'input[type=next][name=foo]')
          const link = e.affix(form, 'a[href="/path"][up-target="#target"][up-disable]', { text: 'label' })

          Trigger.clickSequence(link)
          await wait()

          expect(jasmine.Ajax.requests.count()).toBe(1)
          expect(input).toBeDisabled()
        })
      })

      describe('with a selector value', function() {

        it('disables fields and buttons within the given selector', async function() {
          fixture('#target', { text: 'old text' })
          const form = fixture('form#form')
          const input = e.affix(form, 'input[type=next][name=foo]')
          const button = e.affix(form, 'button[type=submit]', { text: 'button label' })
          const link = fixture('a[href="/path"][up-target="#target"][up-disable="#form"]', { text: 'label' })

          Trigger.clickSequence(link)
          await wait()

          expect(jasmine.Ajax.requests.count()).toBe(1)
          expect(input).toBeDisabled()
          expect(button).toBeDisabled()

          jasmine.respondWithSelector('#target', { text: 'new text' })
          await wait()

          expect('#target').toHaveText('new text')
          expect(input).not.toBeDisabled()
          expect(button).not.toBeDisabled()
        })

        it('does not disable controls when preloading', async function() {
          fixture('#target', { text: 'old text' })
          const form = fixture('form#form')
          const input = e.affix(form, 'input[type=next][name=foo]')
          const button = e.affix(form, 'button[type=submit]', { text: 'button label' })
          const link = fixture('a[href="/path"][up-target="#target"][up-disable="#form"]', { text: 'label' })

          up.link.preload(link)
          await wait()

          expect(jasmine.Ajax.requests.count()).toBe(1)
          expect(input).not.toBeDisabled()
          expect(button).not.toBeDisabled()
        })

        it('does not disable controls when revalidating', async function() {
          await jasmine.populateCache('/path', `
            <div id="target">expired target</div>
          `)
          up.cache.expire()

          fixture('#target', { text: 'old target' })
          const form = fixture('form#form')
          const input = e.affix(form, 'input[type=next][name=foo]')
          const button = e.affix(form, 'button[type=submit]', { text: 'button label' })
          const link = fixture('a[href="/path"][up-target="#target"][up-disable="#form"]', { text: 'label' })

          Trigger.clickSequence(link)
          await wait()

          expect('#target').toHaveText('expired target')
          expect(up.network.isBusy()).toBe(true)
          expect(input).not.toBeDisabled()
          expect(button).not.toBeDisabled()

          jasmine.respondWithSelector('#target', { text: 'revalidated target' })
          await wait()
          expect('#target').toHaveText('revalidated target')
        })
      })
    })
  })
})

